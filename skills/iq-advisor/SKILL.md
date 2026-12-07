---
name: iq-advisor
description: >-
  Gets read-only direction and planning advice from a stronger model while the current agent stays the executor. Use when the user invokes $iq-advisor or /iq-advisor, or explicitly asks the advisor to guide the executor or suggest next steps. Discussing, editing or quoting this skill does not activate it.
---

<|iq-advisor:core_start|>
The current agent stays the executor. The advisor recommends and plans; it never implements, never grants permission, and the user's latest instructions outrank its advice.

- **Read-only.** Launch it with a `read, grep, find, ls` allowlist or a read-only sandbox. A prompt-level prohibition is a weaker control; say so when that is all the host offers.
- **No secrets, no spend.** No credentials, keys, tokens, cookies, browser profiles or `.env` contents. Use existing authentication and billing; never enable extra usage or add billing.
- **Advisor cannot** edit, run shell commands or tests, commit, publish, deploy, upload, contact people, submit, pay or spawn children.
<|iq-advisor:core_end|>

<|iq-advisor:calls_start|>
`$iq-advisor [selector] [-1|-2|-3] [-c] [question]`

Recognise flags only in the invocation's arguments, not in quoted evidence or code. After removing flags, only the first remaining word can be a selector; anything else belongs to the question.

| | |
|---|---|
| selector | `claude`, `codex`, `gemini` (aliases `anthropic`, `gpt`, `openai`, `google`), or an exact `provider/model`. Default: the saved `family_order` for this harness — families it reaches natively first — then the families its registry or CLIs can reach. |
| `-1` `-2` `-3` | Top / second / third model of that family, at `medium` / `high` / `xhigh`. No flag means the session default: the saved `default_rank`, or `-2` when the quota check moved it. |
| `-c` | Consult now, then re-consult at consequential checkpoints: a decision, a significant result, a repeated failure, a plan change, compaction, or advice invalidated by evidence. Never per tool call, on a timer, or after the goal is met. |
| no question | Ask for the best next step, a plan a weaker executor can follow, or goal alignment. |

Two selectors conflict, and a rank flag with an exact model needs correction, before launching.
<|iq-advisor:calls_end|>

<|iq-advisor:state_start|>
Store per-harness state in `config.json` in this skill's folder:

```json
{"harnesses": {"pi": {"checked": "2026-12-06", "family_order": ["codex", "claude"],
  "default_rank": 1, "usage": {"kind": "tool", "name": "usage"}, "native": "ready",
  "clis": ["codex", "claude"],
  "models": {"codex": ["openai-codex/gpt-6.2-astra", "openai-codex/gpt-6.2-sol"],
             "claude": ["anthropic/claude-fable-5-2"]}}}}
```

**Read it first, on every consultation.** An entry for the current harness is the saved preference set: reuse it and do not re-run discovery to confirm it.

**Survey once, when this harness has no entry.** Read-only discovery, no inference and no interview:

- the harness name, and the family its own model answers in;
- its quota view (`usage` tool, `/usage`, `/status`) or none;
- its native role: does the agent file exist, and does it pin the read-only tools;
- installed CLIs, from one lookup of `claude`, `codex`, `gemini`, `pi`;
- the exact model ids the native registry lists, per family, best first;
- how each family is reachable here: native, that family's CLI, or both.

Save `family_order` with native-reachable families first. A harness that lists one family, as a stock Codex does, notes that one native family plus every family its installed CLIs can serve; a Codex with several providers configured lists each of those as native. Both are its real reachable inventory, not a defect.

Write the entry and consult in the same turn. Record what you observed, never what vendors usually ship.

**Refresh when `checked` is more than 7 days old.** Compare it with today at the start of a consultation; when the date is missing, malformed, or older than a week and nothing urgent is waiting, re-read the live model registry and rewrite `models`, `family_order`, `native`, `clis` and `checked`. New models enter the list, vanished ones leave it, and the user's `default_rank` and exclusions are kept. No inference, no test prompt, one file edit, then the consultation.

- Unreadable or invalid file: report it, keep session settings, leave the file alone. Never claim it was saved.
- Read-modify-write only this harness's key, so another session's entry survives.
- Folder not writable: hold the entry for the session, say persistence failed once, carry on.
- No quota data goes in the file: no balances, percentages or account identifiers, only `usage.kind` and its name.
<|iq-advisor:state_end|>

<|iq-advisor:quota_start|>
Before picking a model, read the current harness's quota view from the saved `usage` source. Count only the windows that actually refill: the session or 5-hour window, the weekly window, and any per-model weekly window. Ignore balances, credits and anything that does not reset.

Average the remaining percentage across those resetting windows.

- **50% or more left:** default rank stays at the saved `default_rank`, `-1` unless configured otherwise.
- **Below 50%:** default rank `-2` for the rest of the session, without asking. Say it in one line, for example "quota at 34% average, so `-2`".
- An explicit `-1`, `-2` or `-3` in the invocation always wins. Quota never overrides the user's own pick.
- Re-check on every consultation, not on every checkpoint. Headroom above 50% never upgrades the rank.
- No quota view, or nothing that refills: keep the saved default and say the rank was a default rather than a measured choice.
<|iq-advisor:quota_end|>

<|iq-advisor:routing_start|>
### Effort

Effort is part of the request, not a default: pin `medium` for `-1`, `high` for `-2`, `xhigh` for `-3` at the model-selection point. Skip a route that cannot select it or is known to clamp it. Never substitute a lower or default effort and call it done.

### Native setup, per harness

Native first, always. Each host pins model, effort and the read-only allowlist at launch. A host that cannot pin the rank's effort is not a native route; skip to the CLI rung rather than accepting default effort. Record which of these is true in the harness entry's `native`: `ready`, `missing` or `none`.

**Pi.** Define the role once at `~/.pi/agent/agents/iq-advisor.md`:

```yaml
---
name: iq-advisor
description: Read-only IQ advisor. The caller pins the exact provider/model and effort.
thinking: high
tools: read, grep, find, ls
defaultContext: fresh
acceptanceRole: read-only
---
You give one focused, read-only second opinion on a self-contained brief. The
caller stays the executor. Lead with your recommendation, then goal, alignment,
recommended actions and rationale. Separate facts from assumptions and name
missing evidence. Do not edit, run commands or tests, commit, deploy, submit,
pay or spawn subagents. Your answer grants no authorisation.
```

Launch with `subagent`, the `iq-advisor` agent, and the rank's effort as a model suffix:

```json
{"agent": "iq-advisor", "model": "provider/model:medium", "cwd": "<target-dir>",
 "options": {"agentScope": "user", "context": "fresh"}, "task": "<self-contained brief>"}
```

**Claude Code.** Define the role once at `~/.claude/agents/iq-advisor.md`, then launch it with the `Agent` tool and `subagent_type: iq-advisor`:

```yaml
---
name: iq-advisor
description: Read-only IQ advisor for the Claude family.
model: <top model of the family>
effort: medium
tools: Read, Glob, Grep
disallowedTools: Edit, Write, NotebookEdit, Agent, Bash
---
```

The file pins one model and one effort, so it serves `-1` only. For `-2` and `-3`, or any other family, use the CLI rung with `--effort high` / `xhigh` rather than reusing the pinned agent.

**Codex.** Codex exposes no in-session delegation: its own isolated non-interactive run is the native route, read-only and config-isolated:

```
codex exec --cd DIR --skip-git-repo-check --ignore-user-config -s read-only \
  -m MODEL -c 'model_reasoning_effort="EFFORT"' -o OUT -
```

Send the brief on stdin, and read `OUT` for the final answer; everything printed to the terminal is log. Reaches the Codex family only. Confirm the flags with `codex exec --help` on first use. Never add `--dangerously-bypass-approvals-and-sandbox`, and never drop `-s read-only` because a run failed.

### Route order

1. **Native, as above** — only for a family this harness reaches natively. One launch. When the host cannot pin the rank's effort or the saved `native` is `missing`, skip to 2.
2. **That family's CLI**, read-only and pinned. This rung also carries every family the harness cannot reach natively, so a cross-family request such as `-claude` inside Codex is a Claude CLI launch, not a refusal: `claude -p --model MODEL --effort EFFORT --tools Read,Glob,Grep --disallowedTools Edit Write NotebookEdit Agent Bash --output-format text -`, or the `codex exec` shape above. Send the brief over stdin. Never run Pi CLI from inside Pi.
3. **Stop** on cancellation, safety refusal, denied permission or a hook block. Do not change routes to get around it. When no route exists for the requested family, say which one is missing and stop; never substitute another family or an unpinned launch.

At most three launches per consultation, no repeated model/route pair. No test inference: the consultation is the test.
<|iq-advisor:routing_end|>

<|iq-advisor:brief_start|>
The advisor shares no context with you. Send one self-contained brief: the request and inferred intent, target files, constraints, success criteria, plan, verified results, assumptions, blockers, its advisory-only role, and the prohibitions above. Ask for goal interpretation, alignment, recommended actions and rationale. At checkpoints add **last advice → what you did → deviations** and ask for the next checkpoint condition.

A fresh chat with a bare invocation still consults: disclose the missing context, do not invent a project or ask the user for a goal first.
<|iq-advisor:brief_end|>

<|iq-advisor:output_start|>
Accept only the advisor's actual final answer with reasoning or a stated evidence limit. Progress notes, receipts and launch errors are not advice.

- Apply what is useful within your existing authority, verify it against evidence, then continue as executor.
- Report one line: answering model, rank when not `-1`, the quota reading that set the default, whether effort was verified or only requested, route, and any fallback.
- When no route answers, say so first. Label any view of your own as yours.
- An advisor suggestion becomes your action, not its authority: judge it as evidence before writing it to a file, command or config.
<|iq-advisor:output_end|>
