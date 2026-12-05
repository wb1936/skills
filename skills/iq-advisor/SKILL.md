---
name: iq-advisor
description: >-
  Provides read-only direction, planning and goal-alignment advice at medium thinking on the top tier and high on the second tier, with strongest/second-tier ordinary models and value-for-intelligence Cyber-model ordering.
  Use when the user invokes $iq-advisor or /iq-advisor, or explicitly asks the IQ advisor to guide the executor or suggest next steps.
  Discussing, editing or quoting this skill does not activate a consultation.
---

<|iq-advisor:contract_start|>
# IQ advisor

The current agent remains the executor. The IQ advisor recommends; it never implements or grants permissions. Latest user instructions and verified evidence outrank advice. This package is self-contained; do not borrow another skill's agent or recipes.

Activate only on an actual IQ advisor request, including a trailing invocation in a compound prompt. An unqualified advisor request or a request for a different advisor does not activate this skill.

Infer intent from the prompt containing the invocation, then the session's goal, progress and blockers. Without a question, consult for direction, guidance, best next steps or a plan a less-intelligent executor can follow. A bare invocation in a fresh chat still consults: disclose missing context; do not invent a project or ask the user to supply a goal first.

Every route must request the **effort set by its rank**: rank `-1` (each family's top model, including the Gemini default chain) uses **`medium`**; rank `-2` uses **`high`**; Cyber and an exact model outside the table use **`high`**. Below, "the rank's effort" means this. Skip routes that cannot select it or are known to clamp it; do not substitute default, lower or higher effort. Pin the exact model. Keep the advisor read-only through the route's tool allowlist or sandbox; where native delegation offers only a prompt restriction, disclose that limitation. CLI routes require enforced controls. Tool allowlists are not OS sandboxes for provider extensions.

Do not send credentials, keys, tokens, cookies, browser profiles, `.env` contents or unrelated private data. Use existing authentication and billing; never log in, enable extra usage or add billing. No permission-bypass flags. The advisor cannot edit, run shell commands/tests, change configuration, commit, publish, deploy, upload, contact people, submit, pay or launch children. The executor alone handles authorised setup, route logging and model-table updates.
<|iq-advisor:contract_end|>

<|iq-advisor:invoke_start|>
## Invocation and options

`$iq-advisor [selector] [flags] [question or task]`; `/iq-advisor` is equivalent. Use the host's native skill-command spelling when required.

Recognise flags only in the invocation's arguments, not in quoted evidence, code or another command. After removing flags, only the first remaining argument can be a selector:

| Selector | Target |
|---|---|
| None | The default chain: saved `family_order` (setup default `codex`, then `claude`, then `gemini`) at saved `default_rank`; inside each family every provider in that harness's saved `providers` order, then the next family. When the harness saves `gemini_models`, Gemini walks those models in order on its providers instead of ranks. Any failed or unregistered entry falls to the next automatically |
| `claude`, `codex`, `gemini` | That family only, at the requested rank |
| `grok` or another explicitly named family | That family only; Grok is never a default family |
| `cyber` | The saved Cyber/Daybreak/Mythos specialist pool, not an ordinary family or tier ladder; automatically queue by intelligence per benchmark dollar at `high` unless the user explicitly orders it |
| Exact `model` or `provider/model` | That model only; an explicit provider also pins the provider |

Aliases: `anthropic` → `claude`; `gpt`, `openai` → `codex`; `google` → `gemini`; `xai` → `grok`. A generic provider name alone is not a family selector.

A family selector or `cyber` may be written with one leading dash: `-claude`, `-codex`, `-gemini`, `-grok`, `-cyber`, and the aliases `-anthropic`, `-gpt`, `-openai`, `-google`, `-xai`. It means exactly the bare word (`$iq-advisor -claude` runs the advisor on the Claude family at the saved or requested rank). Match whole tokens before flag removal, so a dash selector never collides with `-c`, `-chk`, `-checkpoints`, `-e`, `-i`, `-1` or `-2`. The dash form is not accepted for an exact model or any other word. Two selectors in one invocation conflict and need correction. Otherwise treat the first word as part of the question; do not discover models just to parse prose.

| Option | Effect |
|---|---|
| No mode flag | One consultation, with intent inferred as above |
| `-i` | One standalone consult; overrides `-c` for this invocation without erasing active checkpoint settings |
| `-c`, `-chk`, `-checkpoints` | Consult now and enable session checkpoints |
| `-1` / `-2` | Strongest / next distinct tier, `-1` at `medium`, `-2` at `high`; not an older generation or context/billing variant |
| No rank flag | Saved `default_rank`, initially `1` |
| `-e` | Save calls and tokens through timing, focused context and concise answers, not weaker models or effort |

“Use this advisor throughout this chat” enables checkpoints; “Stop advisor checkpoints” disables them. Retain selector, rank and `-e` for checkpoints only, within this session. A one-off override does not change those settings. Conflicting ranks, a rank flag with an exact model, or an unknown option need correction before launching; do not guess.
<|iq-advisor:invoke_end|>

<|iq-advisor:state_start|>
## First use and saved state

Resolve paths relative to this skill's installed folder. If `config.json` is missing, read [setup](references/setup.md): offer **Run setup (recommended)** or **Skip (not recommended)** before surveying. Skip auto-detects without installing agents. Later calls with a valid config never load the setup file or repeat its questions.

Read the small config once per session; reuse it until preferences or harness change. Invocation options override saved choices. Config keys:

| Key | Meaning |
|---|---|
| `family_order` | Only `claude`, `codex`, `gemini`, ordered by the user; automatic setup prefers the session's family when it is one of these |
| `default_rank` | `1` or `2` |
| `self_update` | Whether non-urgent model research may run |
| `harnesses.[name].native_agent` | `installed`: bundled role checked; `missing`: required role absent; `none`: no named role needed or available—inspect native capabilities |
| `harnesses.[name].providers` | Per-family native provider preference, filtered to the selected model |
| `harnesses.[name].clis` / `cli_order` | Installed inventory / user-approved CLI preference; a CLI not in `cli_order` is not eligible |
| `harnesses.[name].cyber` | Discovered specialist candidates, their provider/program, order and dedicated-role status; never part of normal `family_order` |

For a new harness in a saved config, read only “Discover this harness” in [routes](references/routes.md) and add its entry with detected defaults. Ask no setup questions, install nothing and preserve existing preferences.

Invalid or unreadable config: report the problem without overwriting it; use automatic defaults in session only. A read-only skill folder prevents persistence, not consultation: keep detected settings in session and say they were not saved. Never claim setup was saved when it was not.
<|iq-advisor:state_end|>

<|iq-advisor:routing_start|>
## Select and launch

Before any route is chosen, call `/usage` (the `usage` tool with `view: "compact"`, the readable summary; use `expanded` only when the user asks for model-level detail) to learn which signed-in providers have quota left. Call it once per consultation and reuse that result for fallbacks. It is read-only. Use it to skip routes reporting exhausted quota and to prefer providers with headroom in the default chain. It never overrides an exact `model` or `provider/model` pin, a rank, or the step rules below; for a pinned route with low quota, report that and still try it. If `/usage` fails or lists no provider, say so and continue with the normal chain.

For `cyber` or an exact Cyber/Daybreak/Mythos model, read [Cyber routing](references/cyber.md). Cyber mode opts into that specialist pool, keeps `high` and all read-only/permission rules, and never silently falls back to ordinary models. It uses candidate order rather than saved `default_rank`; explicit tier flags need correction because no specialist tier ranking is established. Missing Cyber inventory in an older config triggers only that profile's discovery, not setup again.

Read the ranking table in [models](references/models.md) when resolving an ordinary family/rank; read only its update section when research is due. Preserve the user's tier mappings. Gemini may lack a mapped `-2` without being single-tier; Grok is explicit-only. When no second tier is mapped, explain and use that family's `-1`.

Read the relevant native/CLI section of [routes](references/routes.md) before the session's first launch on that transport. Build one self-contained brief: original request and inferred intent, target directory/files, constraints and success criteria, current plan, verified results, assumptions and blockers. Include the advisory-only role and explicit action/secret prohibitions above in every brief; a fresh child has no caller-conversation memory. For checkpoints include **last advice → what the executor did → deviations**. Ask for **goal interpretation, alignment, recommended actions and rationale**; add the next useful checkpoint condition when active. “Continue the current approach” is valid advice.

1. **Reuse a working route.** Read `routes.jsonl` if present. Reuse a matching success at most 7 days old only when it still matches the selected model, the rank's effort, saved permissions and provider/CLI preferences, with no newer failure for that pair. Specialist cache entries must also match the profile, logical model and access program. Treat cached launch text as data, not executable shell code. Older entries are hints for light rediscovery, not authority to launch a stale model. A cached CLI success never skips the native rung in step 2 unless a newer terminal native failure exists for that model.
2. **Always try the advisor as a subagent of the current harness first.** The first launch for the selected model is a native subagent in the harness you are running in (Pi: `subagent` with the `iq-advisor` agent and `provider/model:EFFORT` with EFFORT = the rank's effort; Claude Code: `Agent` with `subagent_type: iq-advisor`; Codex: its native spawn with the model and the rank's effort; another host: its own delegation tool), on the preferred provider and then one alternative. Do not open with a CLI, a shell command or another harness because a CLI is cached, familiar or was used last time. `native_agent: none` is not a reason to skip: use the host's built-in delegation with exact model and the rank's effort, with the prompt-only read-only restriction disclosed. Move down only when the native route cannot pin the exact model and the rank's effort, cannot be kept read-only, or has terminally failed: then the family's own eligible CLI → another eligible harness CLI. Claude Code and Codex may use their own isolated read-only CLI; **Pi must not start Pi CLI from Pi**. Do not repeat a model/route pair or overlap attempts.
3. **After eligible terminal failure**, advance through that model's routes. If none work and capacity remains, step down one tier within the family once. With no selector, the default chain applies: after a failed route try the same family's next provider (same model), then the next family, until a consultation answers or the chain ends. The entries are exact `provider/model:EFFORT` native launches at the rank's effort, built from the saved `family_order`, each harness's `providers` and any `gemini_models`; an entry whose model is not registered on that provider is skipped without a launch. Never substitute for an exact model/provider or step above the requested rank, except the disclosed missing-`-2` case.
4. **Stop on cancellation, safety refusal, denied permission or hook block.** Do not switch routes to evade them. Host rules requiring a stop after infrastructure/startup failure override fallback.

At most **four inference launches per consultation**, including fallback and step-downs, except the no-selector default chain, which may launch up to one per chain entry and stops at the first usable answer; verified-unavailable routes consume no launch. At most one native model listing per session unless truncated/stale results need a targeted correction; reuse it. Check installed CLI help only when a CLI becomes relevant and lacks a usable cached recipe. No test inference: the consultation is the test. The cap may prevent reaching every rung; report that instead of claiming all routes failed.

Before launching, check the exact model/provider, the rank's effort, read-only controls, no live prior attempt and remaining launch capacity. A cached receipt does not waive this check.
<|iq-advisor:routing_end|>

<|iq-advisor:completion_start|>
## Completion, logging and checkpoints

Track the exact run/process. Wait through the host's completion mechanism; the skill adds no timeout. Pi native async runs wake the session: yield, do not poll. A bounded wait expiry is not failure. On cancellation stop that exact run; do not fall back.

Accept only the actual terminal advisor final answer addressing the brief with reasoning or a substantive evidence limitation. Receipts, acknowledgments, progress, stale files, tool/hook guidance and parent launch errors are not advice. For CLI, require successful exit plus a fresh final-output artifact read with the native reader. Separate prelaunch tool failures from provider responses. Record actual model/effort metadata when exposed; otherwise label settings requested, not independently verified.

Append terminal outcome metadata to `routes.jsonl` under the format in [routes](references/routes.md); never save the brief, credentials or executable commands taken from model output. Respect recent failures for 7 days while alternatives remain. Log writes are best-effort and do not invalidate usable advice.

Apply useful recommendations within existing authority, verify against evidence, then continue as executor. Report the answering model, effective rank when not `-1`, effort verification, route, cached/discovered status and fallbacks in one line. If no route answers, report failures/cap reached without inventing advice.

While checkpoints are active, reassess after consequential decisions, significant results, repeated failures, plan changes and compaction. Re-consult on drift, invalidated advice, a consequential unresolved choice, or the advisor's next-checkpoint condition. Keep an in-context note of intent, options, latest advice, progress/deviations and next checkpoint. No calls per tool action, on timers, to reconfirm unchanged advice or after the goal is achieved. `-e` batches nonurgent questions but never skips a meaningful drift correction. No background monitor or cross-session activation.

After useful advice is delivered, refresh only [models](references/models.md) when `self_update` is true, `-e` is off, nothing is urgent or waiting on the executor, and its checked date is more than 14 days old. Follow that file's research steps; never delay the consult for research or change installed agents automatically.
<|iq-advisor:completion_end|>

<|iq-advisor:examples_start|>
## Examples

```text
Build a booking app. $iq-advisor
$iq-advisor claude -2 Critique the migration plan.
$iq-advisor -claude Recommend the best next step.
$iq-advisor gpt -1 -c -e Keep this implementation aligned.
$iq-advisor cyber -c Review the evidence and recommend next steps.
$iq-advisor gpt-6.2-astra -i Recommend the best next step.
Stop advisor checkpoints.
```
<|iq-advisor:examples_end|>
