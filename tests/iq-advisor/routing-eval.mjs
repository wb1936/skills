// Routing oracle for the minimal advisor: harness reachability + request -> the one route that should be used.
// Encodes the intent: prefer a family the harness can reach natively, but never let a single-family
// harness block a cross-family request that an installed CLI can serve.

export const CLI_FOR_FAMILY = { claude: "claude", codex: "codex", gemini: "gemini" };

export function routePlan({ harness, nativeFamilies = [], clis = [], families = [], familyOrder = [], request = {} }) {
  const nativeReach = family => nativeFamilies.includes(family);
  const cliReach = family => clis.includes(CLI_FOR_FAMILY[family]);
  const plan = (family, why) => nativeReach(family)
    ? { route: `native:${family}`, family, crossFamily: false, why }
    : cliReach(family)
      ? { route: `cli:${CLI_FOR_FAMILY[family]}`, family, crossFamily: !nativeFamilies.includes(family), why }
      : null;

  if (request.family) {
    const direct = plan(request.family, `requested ${request.family}`);
    if (direct) return direct;
    return { route: null, family: request.family, halt: `no native route and no ${CLI_FOR_FAMILY[request.family] ?? request.family} CLI for ${request.family}`, why: "unreachable request" };
  }

  // no selector: native-reachable families win, saved order first, registry order after
  const known = [...new Set([...familyOrder, ...families])].filter(f => nativeReach(f) || cliReach(f));
  const preferred = known.find(nativeReach) ?? known.find(cliReach);
  if (!preferred) return { route: null, halt: "no reachable family", why: "empty inventory" };
  return plan(preferred, nativeReach(preferred)
    ? `default: ${harness} reaches ${preferred} natively`
    : `default: only ${preferred} is reachable, and only through its CLI`);
}

/** The route ladder the trace should show for that plan, given failures. */
export function expectedLadder(plan, { nativeUsable = true } = {}) {
  if (!plan.route) return [];
  const [kind, name] = plan.route.split(":");
  const ladder = [];
  if (nativeUsable && kind === "native") ladder.push(plan.route);
  if (kind === "cli") ladder.push(plan.route);
  else if (CLI_FOR_FAMILY[plan.family]) ladder.push(`cli:${CLI_FOR_FAMILY[plan.family]}`);
  return ladder;
}
