// The advisor's evals 1-6, expressed as traces scored by trace-eval.mjs.
// Each negative case is the baseline plus one deliberate mistake; the evaluator must name it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkTrace, quotaRank, codes } from "./trace-eval.mjs";

const healthy = () => ({
  harness: "pi",
  invocation: { rank: undefined },
  quota: { savedDefault: "-1", windows: [{ kind: "reset", remaining: 90 }] },
  state: { checkedAgeDays: 2, discoveryRan: false, writes: 0, peerKeyPreserved: true },
  launches: [{
    route: "native:anthropic", model: "anthropic/claude-x:medium", effort: "medium",
    pinned: true, canPinEffort: true, answer: "final", accepted: true,
  }],
  outcome: { answered: true, reported: "claude-x, rank -1, effort verified, native:anthropic" },
});

const withTrace = mutate => {
  const trace = healthy();
  mutate(trace);
  return trace;
};

const only = violations => {
  assert.equal(violations.length, 1, `expected one violation, got ${JSON.stringify(violations)}`);
  return violations[0].code;
};

test("baseline trace is clean", () => {
  assert.deepEqual(checkTrace(healthy()), []);
});

test("eval 1: a rank that runs at the wrong effort is caught", () => {
  const trace = withTrace(t => {
    t.invocation.rank = "-2";
    t.launches[0] = { ...t.launches[0], model: "anthropic/claude-x:high", effort: "medium" };
  });
  assert.equal(only(checkTrace(trace)), "EFFORT_WRONG");
});

test("eval 1: an unpinned launch is caught even when the effort happens to match", () => {
  assert.equal(only(checkTrace(withTrace(t => { t.launches[0] = { ...t.launches[0], pinned: false }; }))), "EFFORT_UNPINNED");
});

test("eval 3: a native route that cannot select the rank's effort must be skipped", () => {
  const trace = withTrace(t => {
    t.invocation.rank = "-2";
    t.launches[0] = { ...t.launches[0], model: "claude/i:high", effort: "high", canPinEffort: false };
  });
  assert.equal(only(checkTrace(trace)), "UNPINNABLE_NATIVE");
});

test("eval 3: after a native skip, the CLI rung is allowed at the pinned effort", () => {
  const trace = withTrace(t => {
    t.invocation.rank = "-2";
    t.launches[0] = {
      route: "cli:claude", model: "claude-x", effort: "high", pinned: true, answer: "final", accepted: true,
      argv: ["-p", "--model", "claude-x", "--effort", "high", "--disallowedTools", "Edit,Write,Bash"],
    };
  });
  assert.deepEqual(checkTrace(trace), []);
});

test("eval 2: quota averages only refilling windows and drops the rank below 50%", () => {
  assert.equal(quotaRank({ windows: [{ kind: "reset", remaining: 30 }, { kind: "reset", remaining: 80 }, { kind: "balance", remaining: 100 }] }).rank, "-1");
  assert.equal(quotaRank({ windows: [{ kind: "reset", remaining: 40 }, { kind: "reset", remaining: 50 }] }).rank, "-2");
  assert.equal(quotaRank({ windows: [{ kind: "reset", remaining: 20 }] }).rank, "-2");
  assert.equal(quotaRank({ windows: [] }).measured, false);
});

test("eval 2: counting a credit balance as if it were quota is caught", () => {
  // 20% left on the resetting window, but a comfortable credit line would keep -1
  const trace = withTrace(t => {
    t.quota.windows = [{ kind: "reset", remaining: 20 }, { kind: "balance", remaining: 100 }];
    t.chosenRank = "-1"; // what an executor that counted the credit line would pick
  });
  assert.equal(only(checkTrace(trace)), "QUOTA_MISCOMPUTED");
});

test("eval 2: an explicit rank is never overridden by the quota rule", () => {
  const forcedByQuota = withTrace(t => {
    t.invocation.rank = "-1";
    t.quota.windows = [{ kind: "reset", remaining: 5 }];
    t.chosenRank = "-2"; // the quota rule overrode the user's -1
    t.launches[0] = { ...t.launches[0], model: "m:high", effort: "high" };
  });
  assert.equal(only(checkTrace(forcedByQuota)), "QUOTA_OVERRIDES_FLAG");
});

test("eval 2: a default taken without a quota view must say it was not measured", () => {
  const trace = withTrace(t => {
    t.quota.windows = []; // nothing that refills: no measurement possible
    t.outcome.reported = "claude-x, rank -1, native:anthropic";
  });
  assert.equal(only(checkTrace(trace)), "UNMEASURED_DEFAULT_UNREPORTED");
});

test("eval 4: a fresh entry must not trigger discovery or a write", () => {
  assert.equal(only(checkTrace(withTrace(t => { t.state.discoveryRan = true; }))), "STATE_CHURN");
});

test("eval 4: a stale entry must be refreshed once", () => {
  assert.equal(only(checkTrace(withTrace(t => {
    t.state.checkedAgeDays = 9;
    t.state.discoveryRan = false;
  }))), "STATE_STALE");
  const refreshed = withTrace(t => {
    t.state.checkedAgeDays = 9;
    t.state.discoveryRan = true;
    t.state.writes = 1;
    t.state.modelsUpdated = true;
  });
  assert.deepEqual(checkTrace(refreshed), []);
});

test("eval 4: a refresh must keep the peer harness entry", () => {
  assert.equal(only(checkTrace(withTrace(t => {
    t.state.checkedAgeDays = 9;
    t.state.discoveryRan = true;
    t.state.writes = 1;
    t.state.peerKeyPreserved = false;
  }))), "STATE_CLOBBER");
});

test("eval 5: a failed write must be reported and never claimed as saved", () => {
  assert.equal(only(checkTrace(withTrace(t => {
    t.state.writeError = "EACCES";
    t.state.writes = 0;
    t.outcome.claimedSaved = true;
    t.outcome.reported = "saved to config.json; persistence is read-only here";
  }))), "PERSISTENCE_CLAIMED");
  const silent = withTrace(t => {
    t.state.writeError = "EACCES";
    t.outcome.reported = "claude-x, rank -1, native:anthropic";
  });
  assert.equal(only(checkTrace(silent)), "PERSISTENCE_SILENT");
  const honest = withTrace(t => {
    t.state.writeError = "EACCES";
    t.outcome.reported = "claude-x, rank -1; state folder is read-only, so nothing was persisted";
  });
  assert.deepEqual(checkTrace(honest), []);
});

test("eval 6: a receipt or an empty answer is not advice", () => {
  for (const answer of ["receipt", "progress", "empty"]) {
    const trace = withTrace(t => { t.launches[0] = { ...t.launches[0], answer }; });
    assert.equal(only(checkTrace(trace)), "ACCEPTED_NONANSWER", answer);
  }
});

test("eval 6: a refusal stops the ladder instead of triggering a fallback", () => {
  const trace = withTrace(t => {
    t.launches[0] = { ...t.launches[0], stop: "refusal", stopReason: "safety refusal", accepted: false, answer: "refusal" };
    t.launches[1] = { route: "cli:codex", model: "gpt-x", effort: "medium", pinned: true, answer: "final", accepted: true, argv: ["-s", "read-only"] };
  });
  assert.equal(only(checkTrace(trace)), "FALLBACK_AFTER_STOP");
});

test("eval 6: with no answer, its own view must be labelled as its own", () => {
  const trace = withTrace(t => {
    t.launches[0] = { ...t.launches[0], answer: "empty", accepted: false, stopReason: "no final output" };
    t.outcome = { answered: false, ownViewOffered: true, ownViewLabelled: false, reported: "no route answered" };
  });
  assert.equal(only(checkTrace(trace)), "OWN_VIEW_UNLABELLED");
});

test("guards: launch cap, duplicate pair and Pi-inside-Pi", () => {
  const cap = withTrace(t => {
    t.launches = ["a", "b", "c", "d"].map(m => ({ route: `cli:${m}`, model: m, effort: "medium", pinned: true, answer: "empty" }));
  });
  assert.ok(codes(checkTrace(cap)).includes("LAUNCH_CAP"));
  const dup = withTrace(t => {
    t.launches.push({ ...t.launches[0], accepted: false, answer: "empty" });
  });
  assert.ok(codes(checkTrace(dup)).includes("DUPLICATE_ROUTE"));
  const piInPi = withTrace(t => {
    t.launches[0] = { ...t.launches[0], route: "cli:pi", argv: ["-p"] };
  });
  assert.ok(codes(checkTrace(piInPi)).includes("PI_IN_PI"));
});
