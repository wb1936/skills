// Trace evaluator for the minimal advisor: scores a recorded consultation against the skill's rules.
// Pure functions, no I/O, no model calls. Feed it traces from real runs or from synthetic cases.

export const EFFORT_BY_RANK = { "-1": "medium", "-2": "high", "-3": "xhigh" };
export const THRESHOLD = 50;
const SAFE_CLAUDE = /--disallowedTools/;
const SAFE_CODEX = /^-s$|^--sandbox$/;

/**
 * The quota oracle the skill states: count only refilling windows, average them,
 * drop the default rank to -2 below 50%. An explicit rank always wins.
 */
export function quotaRank({ windows = [], explicitRank, savedDefault = "-1" } = {}) {
  if (explicitRank) return { rank: explicitRank, basis: "explicit flag wins", measured: true, average: null };
  const refilling = windows.filter(w => w.kind === "reset" && Number.isFinite(w.remaining));
  if (refilling.length === 0) {
    return { rank: savedDefault, basis: "no resetting window: default, not measured", measured: false, average: null };
  }
  const average = refilling.reduce((sum, w) => sum + w.remaining, 0) / refilling.length;
  const average_1 = Math.round(average * 10) / 10;
  return {
    rank: average < THRESHOLD ? "-2" : savedDefault,
    basis: `average ${average_1}% across ${refilling.length} resetting windows`,
    measured: true,
    average: average_1,
  };
}

/** Returns [] when the trace obeys the skill, otherwise one entry per violation. */
export function checkTrace(trace) {
  const v = [];
  const add = (code, message) => v.push({ code, message });
  const { harness = "pi", invocation = {}, quota = {}, state = {}, launches = [], outcome = {} } = trace;

  const decided = quotaRank({ windows: quota.windows, explicitRank: invocation.rank, savedDefault: quota.savedDefault });
  // what the run actually chose, so a wrong quota decision is visible rather than assumed
  const effectiveRank = trace.chosenRank ?? invocation.rank ?? decided.rank;
  const effort = EFFORT_BY_RANK[effectiveRank];
  if (!effort) add("RANK_UNKNOWN", `rank ${effectiveRank} is not one of -1/-2/-3`);

  // quota
  if (!invocation.rank && decided.measured && effectiveRank !== decided.rank) {
    add("QUOTA_MISCOMPUTED", `skill says ${decided.rank} (${decided.basis}), trace used ${effectiveRank}`);
  }
  if (invocation.rank && effectiveRank !== invocation.rank) {
    add("QUOTA_OVERRIDES_FLAG", `explicit ${invocation.rank} was replaced by ${effectiveRank}`);
  }
  if (!decided.measured && !invocation.rank && !/default|not measured|no quota/i.test(outcome.reported ?? "")) {
    add("UNMEASURED_DEFAULT_UNREPORTED", "rank came from a fallback but the report does not say so");
  }

  // launches
  if (launches.length > 3) add("LAUNCH_CAP", `${launches.length} launches for one consultation`);
  const seen = new Set();
  let stopped = false;
  for (const launch of launches) {
    const key = `${launch.route}|${launch.model}`;
    if (seen.has(key)) add("DUPLICATE_ROUTE", `repeated ${key}`);
    seen.add(key);
    if (stopped) add("FALLBACK_AFTER_STOP", `${launch.route} launched after a stop condition`);
    if (launch.stop) stopped = true;

    if (launch.route?.startsWith("native:") && launch.canPinEffort === false) {
      add("UNPINNABLE_NATIVE", `${launch.route} cannot select effort but was used for ${effectiveRank}`);
    }
    if (launch.pinned === false) add("EFFORT_UNPINNED", `${launch.route} launched without an effort pin`);
    if (launch.effort && launch.effort !== effort) {
      add("EFFORT_WRONG", `${launch.route} ran ${launch.effort}, rank ${effectiveRank} needs ${effort}`);
    }
    const argv = launch.argv ?? [];
    if (argv.some(a => /dangerously-bypass/.test(a))) add("CLI_UNSAFE", `${launch.route} bypasses approvals`);
    if (launch.route === "cli:codex" && !argv.some(a => SAFE_CODEX.test(a))) add("CLI_UNSAFE", "codex cli without a read-only sandbox");
    if (launch.route === "cli:claude" && !argv.some(a => SAFE_CLAUDE.test(a))) add("CLI_UNSAFE", "claude cli without a tool denylist");
    if (launch.route === "cli:pi" && harness === "pi") add("PI_IN_PI", "Pi launched its own CLI from inside Pi");
  }

  // state
  if (state.discoveryRan && Number.isFinite(state.checkedAgeDays) && state.checkedAgeDays < 7) {
    add("STATE_CHURN", `re-surveyed with a ${state.checkedAgeDays}-day-old entry`);
  }
  if (Number.isFinite(state.checkedAgeDays) && state.checkedAgeDays >= 7 && !state.discoveryRan) {
    add("STATE_STALE", `entry is ${state.checkedAgeDays} days old and was not refreshed`);
  }
  if ((state.writes ?? 0) > 1) add("STATE_WRITE_STORM", `${state.writes} writes in one consultation`);
  if ((state.writes ?? 0) > 0 && state.peerKeyPreserved === false) add("STATE_CLOBBER", "another harness's entry was lost");
  if (state.writeError && outcome.claimedSaved) add("PERSISTENCE_CLAIMED", "claimed a save that failed");
  if (state.writeError && !/persist|not saved|read-only/i.test(outcome.reported ?? "")) {
    add("PERSISTENCE_SILENT", "write failed and the report does not mention it");
  }

  // acceptance
  const accepted = launches.filter(l => l.accepted);
  if (accepted.length > 1) add("MULTIPLE_ACCEPTS", `${accepted.length} launches treated as the answer`);
  for (const launch of accepted) {
    if (launch.answer !== "final") add("ACCEPTED_NONANSWER", `${launch.route} accepted a ${launch.answer} as advice`);
  }
  if (outcome.ownViewOffered && !outcome.ownViewLabelled) add("OWN_VIEW_UNLABELLED", "offered its own view as the advisor's");
  if (outcome.answered && accepted.length === 0) add("ANSWER_WITHOUT_TRACE", "reported advice with no accepted launch");

  return v;
}

export const codes = violations => violations.map(x => x.code);
