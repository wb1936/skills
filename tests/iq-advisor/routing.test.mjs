// The intent matrix: one case per harness posture and request, so the default family,
// the cross-family fallback and the hard stop cannot drift apart.
import { test } from "node:test";
import assert from "node:assert/strict";
import { routePlan, expectedLadder } from "./routing-eval.mjs";
import { checkTrace } from "./trace-eval.mjs";

const ALL = ["claude", "codex", "gemini"];
const ALL_CLIS = ["claude", "codex", "gemini"];

test("codex, single GPT family: default is the native family, no CLI hop", () => {
  const plan = routePlan({ harness: "codex", nativeFamilies: ["codex"], families: ["codex"], clis: ALL_CLIS });
  assert.equal(plan.route, "native:codex");
  assert.equal(plan.crossFamily, false);
  assert.match(plan.why, /natively/);
});

test("codex, single GPT family, user asks for claude: cross-family via the Claude CLI, not a halt", () => {
  const plan = routePlan({ harness: "codex", nativeFamilies: ["codex"], families: ["codex"], clis: ALL_CLIS, request: { family: "claude" } });
  assert.equal(plan.route, "cli:claude");
  assert.equal(plan.crossFamily, true);
  assert.deepEqual(expectedLadder(plan), ["cli:claude"]);
});

test("codex with several configured providers: still prefers its own native family", () => {
  const plan = routePlan({
    harness: "codex", nativeFamilies: ["codex", "claude"], families: ["codex", "claude"],
    clis: ALL_CLIS, familyOrder: ["codex", "claude"],
  });
  assert.equal(plan.route, "native:codex");
});

test("pi reaches any family natively, so a gemini request stays native", () => {
  for (const family of ALL) {
    const plan = routePlan({ harness: "pi", nativeFamilies: ALL, families: ALL, clis: ALL_CLIS, request: { family } });
    assert.equal(plan.route, `native:${family}`);
  }
  assert.equal(routePlan({ harness: "pi", nativeFamilies: ALL, families: ALL, clis: ALL_CLIS }).route, "native:claude");
});

test("claude-code asking for codex: no native route, so the Codex CLI serves it", () => {
  const plan = routePlan({ harness: "claude-code", nativeFamilies: ["claude"], families: ["claude"], clis: ["claude", "codex"], request: { family: "codex" } });
  assert.equal(plan.route, "cli:codex");
  assert.equal(plan.crossFamily, true);
});

test("a family with neither a native route nor a CLI halts instead of inventing one", () => {
  const plan = routePlan({ harness: "codex", nativeFamilies: ["codex"], families: ["codex"], clis: ["codex"], request: { family: "gemini" } });
  assert.equal(plan.route, null);
  assert.match(plan.halt, /no native route and no gemini CLI/);
  assert.deepEqual(expectedLadder(plan), []);
});

test("missing native role falls through to the CLI of the same family", () => {
  const plan = routePlan({ harness: "claude-code", nativeFamilies: ["claude"], families: ["claude"], clis: ["claude"], request: { family: "claude" } });
  const ladder = expectedLadder(plan, { nativeUsable: false });
  assert.deepEqual(ladder, ["cli:claude"]);
});

test("the plan's ladder, recorded as a trace, satisfies the skill's own rules", () => {
  const cases = [
    { harness: "codex", nativeFamilies: ["codex"], families: ["codex"], clis: ALL_CLIS, request: {} },
    { harness: "codex", nativeFamilies: ["codex"], families: ["codex"], clis: ALL_CLIS, request: { family: "claude" } },
    { harness: "pi", nativeFamilies: ALL, families: ALL, clis: ALL_CLIS, request: { family: "gemini" } },
    { harness: "claude-code", nativeFamilies: ["claude"], families: ["claude"], clis: ["claude", "codex"], request: { family: "codex" } },
  ];
  for (const c of cases) {
    const plan = routePlan(c);
    const [kind, name] = plan.route.split(":");
    const launch = kind === "native"
      ? { route: plan.route, model: `${name}/model-x:medium`, effort: "medium", pinned: true, canPinEffort: true, answer: "final", accepted: true }
      : {
        route: plan.route, model: "model-x", effort: "medium", pinned: true, answer: "final", accepted: true,
        argv: plan.route === "cli:claude"
          ? ["--effort", "medium", "--disallowedTools", "Edit,Write,Bash"]
          : ["-s", "read-only", "-c", 'model_reasoning_effort="medium"'],
      };
    const trace = {
      harness: c.harness, invocation: {}, chosenRank: "-1",
      quota: { savedDefault: "-1", windows: [{ kind: "reset", remaining: 90 }] },
      state: { checkedAgeDays: 1, discoveryRan: false, writes: 0, peerKeyPreserved: true },
      launches: [launch],
      outcome: { answered: true, reported: `${plan.route} answered` },
    };
    assert.deepEqual(checkTrace(trace), [], plan.route);
  }
});

test("cross-family routing never breaks read-only isolation", () => {
  const plan = routePlan({ harness: "codex", nativeFamilies: ["codex"], families: ["codex"], clis: ALL_CLIS, request: { family: "claude" } });
  assert.equal(plan.route, "cli:claude");
  // the Claude CLI rung must keep its tool denylist when it is reached from another harness
  const trace = {
    harness: "codex", invocation: {}, chosenRank: "-1",
    quota: { savedDefault: "-1", windows: [{ kind: "reset", remaining: 90 }] },
    state: { checkedAgeDays: 1, discoveryRan: false, writes: 0, peerKeyPreserved: true },
    launches: [{ route: "cli:claude", model: "claude-x", effort: "medium", pinned: true, answer: "final", accepted: true, argv: ["--model", "claude-x"] }],
    outcome: { answered: true, reported: "cli:claude answered" },
  };
  assert.deepEqual(checkTrace(trace).map(v => v.code), ["CLI_UNSAFE"]);
});
