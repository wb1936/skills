# Cyber specialist profile

Read only for `cyber`, an exact Cyber/Daybreak/Mythos selection, or setup's specialist inventory. This opts into existing specialist access; it never grants that access or starts security testing. Keep `high` in one-off and checkpoint modes, the main skill's four-launch cap, native-first ladder, cancellation/refusal rules and read-only boundary.

<|iq-advisor:cyber_candidates_start|>
## Candidates and exact mappings

This is a specialist pool, not a `-1`/`-2` tier family. Ignore ordinary saved `default_rank`; explicit rank flags need correction. The shorthands “GPT 6.1 Cyber” and “GPT 6 Cyber” mean the mapped Sol Cyber candidates below, not assumed ids `gpt-6.1-cyber` or `gpt-6-cyber`.

| Logical candidate | Selectable Pi id when listed | Upstream model | `access_programs.cyber` / Codex CLI program |
|---|---|---|---|
| `gpt-6.1-sol-cyber` | Alias above, or exact `gpt-6.1-sol` with explicit program | `gpt-6.1-sol` | `standard` |
| `gpt-6-sol-cyber` | Alias above, or exact `gpt-6-sol` with explicit program | `gpt-6-sol` | `daybreak_blue` |
| `gpt-daybreak-blue-latest` | `gpt-daybreak-blue-latest` | `gpt-daybreak-blue-latest` | `daybreak_blue` |
| `claude-mythos-5-2` | Exact Mythos id on a configured Claude provider | `claude-mythos-5-2` | Not applicable; never send an OpenAI program to Claude |

These OpenAI mappings come from the existing local provider/CLI contracts, not ordinary model-name inference. `standard` for GPT‑6.1 Sol Cyber is explicit Cyber routing, **not Daybreak Blue**. Do not send a Pi `-cyber` alias verbatim to Codex CLI. Do not replace Mythos with Fable and call it Mythos. Additional/newer specialist ids require observed registry entries and established wire/program mappings before eligibility; do not automatically include Daybreak Red or other unrequested programs.

**When the user states an explicit queue** (for example GPT‑6.1 Sol Cyber → GPT‑6 Sol Cyber → Daybreak Blue → Mythos 5.2, all at `high`), save that order during setup with `order_source: "user"`, `ranking_metric: "user_preference"` and `ranking_status: "user_ordered"`. Filter out unavailable/excluded candidates without changing the remaining relative order. Research, cache hits and the VFM ranker must not override it unless the user changes the preference. Keep Daybreak's dedicated upstream id; its foundation is not inferred from its display name.

Without an explicit user queue, **Automatic order is value-for-intelligence at `high`, across providers**: descending `AA Intelligence Index / AA cost per benchmark task in USD`. Use the same index version and high effort for both inputs. This is a value heuristic, not a claim that index points are linear intelligence or that API benchmark cost equals subscription quota usage. Do not use per-million-token price, remaining quota or a prepaid plan to invent a zero/infinite cost. Filter for permitted/available routes before ranking; native convenience and cached success do not outrank better value.

Optional VFM comparison data—not an override of the explicit queue—uses these labelled proxies: [Artificial Analysis](https://artificialanalysis.ai/leaderboards/models), checked 2026-11-10, lists ordinary Sol 6.1/high at 50 and $0.59/task (about 84.75 points/$), and Fable 5.2/high at 62 and $9.08/task (about 6.83 points/$). [The Decoder](https://the-decoder.com/claude-fable-5-2-and-mythos-5-2-cement-anthropics-ai-lead-just-before-its-ipo/) reports Mythos/Fable 5.2 share a foundation. These are not measured Cyber/Mythos scores or costs; their actual value may differ. Replace a candidate's proxy with direct same-effort specialist evidence when established. Do not invent scores or silently equate an upstream model's score with its Cyber variant.

Use the bundled [metadata ranker](../scripts/rank-cyber.mjs): run `node <skill-dir>/scripts/rank-cyber.mjs` with only this profile's JSON on stdin, then parse stdout. It reads stdin and writes stdout only: no network, inference, authentication or config writes. If Node is unavailable, calculate the same ratio with the host's arithmetic tools; do not install a runtime. Apply it when setup/discovery creates inventory or value inputs/preferences change, and reuse the resulting queue rather than reranking on every tool call.

Supply each priced candidate's `value` metadata: `intelligence_index`, `cost_per_task_usd`, `effort: "high"`, common `index_version`, source URL and `kind` (`specialist`, `upstream_proxy` or `shared_foundation_proxy`). Profile `value_index_version` selects the common version. Missing/mismatched data, nonfinite values and nonpositive costs are **unranked**, never free or guessed. Unranked specialists stay after ranked candidates in stable order, without claiming they are worse value. Ties prefer higher intelligence, then lower cost, then the existing order.

Save `order_source: "vfm"`, `ranking_metric: "aa_index_per_usd_task"`, and `ranking_status: "provisional"` while any proxy or unranked candidate remains. Direct complete specialist evidence may be labelled `measured`, not access-verified. Explicit user ordering is saved as `order_source: "user"` and wins. Legacy automatic intelligence/Blue-first inventories must be reranked under VFM only when no current explicit user queue applies; a cached route must not restore the old order. New research retains the non-urgent/14-day/`-e` limits, never a benchmark inference. The launch cap may leave some candidates untried; disclose that.
<|iq-advisor:cyber_candidates_end|>

<|iq-advisor:cyber_inventory_start|>
## Discover and save specialist inventory

Reuse the harness model listing. For each logical candidate, look for exact aliases or the explicitly mapped upstream id, under the session's preferred provider, then other configured providers. Include observed `openai-codex` and `openai` entries; their catalogues may differ. For Mythos inspect the configured Claude bridge/provider. A directory, old recipe, another provider's catalogue or a truncated listing is not evidence that a provider exposes the model.

Record `configured` only for an observed exact id whose transport can set the model, high effort and program. It means configuration evidence, not successful inference/entitlement; a missing dedicated role still prevents that native launch. If an alias is absent but its upstream id is observed, the table plus this package's wire hook may establish the explicit-program route. Never create a new provider, register speculative model aliases, read auth files, enable Extra Usage or log in during discovery. Unsupported native routes may still have an eligible CLI route after installed-help checks.

Store this under `harnesses.[name].cyber` in `config.json`. Example shape for a machine that actually lists these candidates—replace observations and date, and do not copy as proof of access:

```json
{"checked":"2026-11-10","native_agent":"missing","order_source":"user","ranking_metric":"user_preference","value_index_version":"v5.0.1","ranking_status":"user_ordered","candidates":[{"provider":"openai-codex","model":"gpt-6.1-sol","logical_model":"gpt-6.1-sol-cyber","program":"standard","status":"configured","value":{"intelligence_index":50,"cost_per_task_usd":0.59,"effort":"high","index_version":"v5.0.1","kind":"upstream_proxy","source":"https://artificialanalysis.ai/leaderboards/models"}},{"provider":"openai-codex","model":"gpt-6-sol","logical_model":"gpt-6-sol-cyber","program":"daybreak_blue","status":"configured"},{"provider":"openai-codex","model":"gpt-daybreak-blue-latest","logical_model":"gpt-daybreak-blue-latest","program":"daybreak_blue","status":"configured"},{"provider":"anthropic","model":"claude-mythos-5-2","logical_model":"claude-mythos-5-2","program":null,"status":"configured","value":{"intelligence_index":62,"cost_per_task_usd":9.08,"effort":"high","index_version":"v5.0.1","kind":"shared_foundation_proxy","source":"https://artificialanalysis.ai/leaderboards/models"}}]}
```

`model` is the exact selectable id, `logical_model` identifies the table row, `program` is the required access program (null for Mythos), and array order is preference. A verified CLI-only candidate may use `provider: "codex-cli"` or `"claude-cli"` with `model` set to the upstream id, still marked `configured` until an actual answer. Such a route also requires that CLI in `cli_order`. `native_agent` tracks the dedicated Pi Cyber role, not the normal role. Keep an empty candidates array when none were observed.

Older configs missing `cyber`: discover only this profile on its first use, save the new object if writable, preserve all other settings, and do not reload setup or repeat its interview. A checked inventory older than 7 days is a discovery hint; refresh metadata without inference. Respect explicit user exclusions. Keep settings in session when persistence fails.
<|iq-advisor:cyber_inventory_end|>

<|iq-advisor:cyber_transport_start|>
## Native and CLI routes

Follow the explicit user queue before transport selection. Only when no user order exists, choose the best-value eligible candidate; a convenient native route must not outrank a higher-VFM specialist reachable through a permitted CLI. For each selected logical candidate, apply native current-harness → own-family CLI → other permitted harnesses before moving to the next specialist, within the same four-launch cap. If no specialist can answer, report that limitation; do not fall back to an ordinary Sol, Fable or other family. Exact model/provider selection still pins that choice.

### OpenAI native Pi

Use this package's [Cyber role template](../agents/pi-cyber.md) as `iq-advisor-cyber`, only with `openai` or `openai-codex`. It exposes only `read, grep, find, ls`, fresh context and the sole explicit [wire extension](../extensions/cyber-wire.ts), with ambient extensions disabled. The extension changes only the known model id and `access_programs.cyber`; it does not replace prompts, add tools, register models, access credentials or grant entitlement. The dedicated role aborts its run and returns no usable request payload when model/provider mapping fails; it never leaves an unmapped ordinary request intact.

On an approved setup install, render `__IQ_SKILL_DIR__` in the template to this skill's resolved absolute path (forward slashes), then exclusively create the user-agent file. Never install the unrendered template, overwrite an existing role, or enable this extension globally. Skip never installs it. If the dedicated role is missing or undiscovered, native OpenAI specialist attempts are unavailable; use eligible CLI rather than borrowing another advisor role or loading arbitrary prompt-changing extensions.

Pin `provider/SELECTABLE_ID:high`, with agent `iq-advisor-cyber`, user scope, fresh context and the same async/cwd fields as the ordinary Pi example. Check actual role/tool/extension metadata before launch. Outside Pi, native OpenAI delegation is eligible only if it exposes exact model, program and high-effort controls; otherwise use CLI.

### OpenAI Codex CLI

Require installed `codex exec --help` to advertise `--cyber-access-program`. Use the ordinary package's isolated read-only Codex recipe with **upstream model** from the table, add `--cyber-access-program PROGRAM`, and retain `model_reasoning_effort="high"`, `--ignore-user-config`, `--sandbox read-only` and applicable Windows sandbox settings. An unsupported flag makes the route unavailable; never omit it to get a response. No Pi-local `-cyber` id goes to CLI.

### Mythos

Use the ordinary package's `iq-advisor` read-only native role through the exact configured Claude provider at `high`; retain only the provider extension needed to reach that model and verify no extra model-facing tools. Do not attach the OpenAI wire extension. In Claude Code, the bundled ordinary role is pinned to Fable, so use the eligible Claude CLI with `--model claude-mythos-5-2 --effort high` and the package's isolated read-only flags. If the exact Mythos model is unavailable or refused, record that outcome under the normal fallback/stop policy; do not substitute an ordinary Claude under its name.

Sending a requested program is not evidence the server granted it. On success disclose logical model, actual upstream model, requested/verified program, provider/transport and effort; never label `standard` as Daybreak.
<|iq-advisor:cyber_transport_end|>

<|iq-advisor:cyber_brief_start|>
## Brief, acceptance and cache

Include the user's actual authorised objective, target/scope limits, evidence and negative controls supplied, current hypothesis and missing proof. Infer guidance intent as usual without inventing permission, running tests, contacting targets or making a finding stronger than the evidence. Keep technical validity, protected impact, reproducibility, scope eligibility, duplicate status, severity, payout confidence, report quality, local readiness and verified remote submission separate. An evidence/readiness assessment is not submission authority.

For source review/remediation or an unverified lead, ask for proportionate next steps and evidence limitations, not an invented confirmed vulnerability. The executor remains responsible for any separately authorised actions. The advisor itself stays read-only with no shell, testing, exploitation, submission or nested delegation.

Add `profile: "cyber"`, `logical_model` and `program` to specialist `routes.jsonl` outcomes; use `rank: null` because this pool has no tier ranking. Never match a normal Sol cache entry to a Cyber request or reuse a `standard` route as `daybreak_blue`. Preserve all existing cache freshness, failure masking and permission checks. Log only actual outcomes and distinguish requested access from confirmed server metadata.
<|iq-advisor:cyber_brief_end|>
