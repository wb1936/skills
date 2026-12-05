# First-call setup

Read only when `config.json` is absent. This is an interview and read-only inventory, not an advisor invocation: no inference, login, billing change or test request. The outcome is a small config next to `SKILL.md`; successful later calls do not load this file.

<|iq-advisor:setup_choice_start|>
## 1. Offer setup or skip

Ask before surveying:

> How would you like to set up the IQ advisor?
> - **Run setup (recommended)** — inspect the tools available, ask about what you actually use, and save your preferences.
> - **Skip (not recommended)** — auto-detect routes and save defaults without installing anything.

Use an exposed native question/choice tool when available (`AskUserQuestion` or `request_user_input` are examples, not assumed APIs). Inspect its schema and honour option/batch limits. Do not search unrelated MCP services or use a supervisor tool as a user questionnaire. With no available question tool, ask in chat and wait. For an explicitly unattended run, or when the user asks to bypass setup urgently, take Skip and disclose it; urgency alone does not make up answers.
<|iq-advisor:setup_choice_end|>

<|iq-advisor:setup_survey_start|>
## 2. Survey available programming tools

Resolve the actual home and current harness; do not assume Windows paths. Use read-only shell/host discovery. Inventory is evidence of configuration, not authentication or successful inference.

| Find | Bounded check |
|---|---|
| Current harness and provider | Session metadata when exposed; otherwise record unknown. Harness keys: `pi`, `claude-code`, `codex`, `cursor`, `gemini-cli`, `opencode`, `omp`, `grok`. |
| Installed CLIs | One batch lookup of `claude`, `codex`, `gemini`, `grok`, `pi`, `opencode`, `omp`, `cursor-agent`; Bash: `command -v NAME` then `NAME.cmd`; PowerShell: `Get-Command`. |
| Recent-use hints | One metadata-only batch listing of existing `~/.claude`, `~/.codex`, `~/.pi`, `~/.gemini`, `~/.cursor`, `~/.grok`, `~/.omp`, `~/.config/opencode`. A top-level mtime within 30 days is only a hint, not proof of use or login. Do not open histories or sessions. |
| Native models/providers | Use the harness's exposed registry, in Pi `subagent({ action: "models" })`, and the ranking table in [models](models.md). Record providers for either mapped tier with exact ids and `high` support. Reuse the listing for the consult; truncated output leaves unseen entries unknown, not absent. |
| Specialist inventory | Reuse the native listing to find Cyber/Daybreak/Mythos candidates under [Cyber routing](cyber.md). Record exact provider/model and required program, including `openai-codex` candidates when observed. This adds profile inventory, not normal default families or verified entitlement. |
| Native role/control | For Pi and Claude Code inspect `iq-advisor.md` under the host's user agent root. Check the exact read-only tools and effort against this package's [Pi role](../agents/pi.md) or [Claude role](../agents/claude-code.md). Do not trust filename existence alone. Built-in native delegation needs no installed role. |

Never inspect credential/config secret values, `.env` contents or session text. Prefer one query per row; use a targeted follow-up only to resolve truncation affecting a real choice. Failed checks stay unknown; do not probe with inference.
<|iq-advisor:setup_survey_end|>

<|iq-advisor:setup_questions_start|>
## 3. Ask only relevant questions — guided path

Count at most five preference questions after the setup/skip choice. Offer only observed choices and an “other/unsure” response when the tool permits. Recommended values come from the defaults below, not an assumption that the user has paid access.

Ask the family-order question first when applicable, then derive provider/rank questions from that answer. Batch the remaining independent questions within the host tool's limits. Group provider choices into one multipart question for the first two chosen families.

| Condition | Question and stored answer |
|---|---|
| At least two of `claude`, `codex`, `gemini` have a native candidate, own CLI or a multi-provider harness listing the target | Which should a bare call use first, then next? → `family_order`. Do not offer Grok or other single-tier families. |
| At least one of the first two chosen families has multiple native providers | Which provider do you actually use for each, including any subscription/API preference? → per-family `providers` order. Do not infer billing from provider names. |
| At least two eligible CLIs are installed | Which are actually used and signed in? Select any and order them if useful → `cli_order`. Include Claude Code/Codex's own CLI; exclude Pi CLI while in Pi. |
| A chosen family has a mapped second tier | Default to `-1` (strongest) or `-2` (next tier, usually cheaper)? → `default_rank`. |
| A required bundled role is missing | Install this skill's read-only role in the current harness? → `native_agent`. Default **no**. |
| A question slot remains | Allow non-urgent model-ranking research? → `self_update`. |

When specialists were detected, include an optional specialist-order part in the provider question rather than adding another mandatory interview. Show only observed Cyber/Daybreak/Mythos candidates, label their access unverified, and save the chosen order in this harness's `cyber.candidates` with `order_source: "user"`. Skipping inherits an explicit user queue documented in `references/cyber.md` when present, with `order_source: "user"`, retaining only observed eligible candidates in that order. Without a user queue, rank specialists by high-effort intelligence per AA benchmark-task dollar, with `order_source: "vfm"`, using the packaged ranker. Save `ranking_status: "provisional"` for proxies/incomplete comparisons; unpriced specialists remain unranked, never assigned invented scores or zero costs. The agent-install question may cover the separate bundled Cyber role as well; install neither without agreement.

Plain-chat fallback: use a numbered list with lettered choices, accept an order such as `1: b a c` and a selection such as `3: a c`. Wait for the reply; use defaults only for omitted/unsure answers or questions not asked, not while the user is still answering.

Install only on explicit agreement, using the bundled definition and exclusive creation at the resolved agent path. Never overwrite a different existing role. Incompatible existing definitions remain untouched and make the role unavailable. Reload may be needed before the host discovers a new role; use CLI meanwhile rather than claiming installation proves executability.
<|iq-advisor:setup_questions_end|>

<|iq-advisor:setup_save_start|>
## 4. Apply defaults and save

Skip never installs anything. For skipped or unanswered preferences:

| Key | Default |
|---|---|
| `family_order` | `claude`, `codex`, `gemini`; put the session family first only when it is one of these. Keep families with an observed native/CLI candidate; if none can be established, retain the three as unverified preferences, not claimed access. |
| `providers` | Session provider when it lists the selected model, then provider preferences in `references/routes.md`, then other exact-model candidates; retain at most three per family. |
| `cli_order` | Eligible installed CLIs with recent-use hints first. Include installed own-family CLIs even when recency is unknown. Include the current harness's safe one-shot CLI, but never Pi CLI inside Pi. Guided exclusions override detection. |
| `default_rank` | `1` |
| `native_agent` | `installed` only for a compatible bundled role; `missing` for absent/incompatible required role; `none` when no named role is required/available. |
| `self_update` | `true` |

Use canonical family keys and host names from `SKILL.md`. Save only preferences/inventory; no account identifiers, credentials or raw file contents. Example shape (replace the date and observations):

```json
{"setup":"2026-11-10","mode":"guided","family_order":["claude","codex","gemini"],"default_rank":1,"self_update":true,"harnesses":{"pi":{"native_agent":"installed","providers":{"claude":["anthropic"],"codex":["openai","openai-codex"]},"clis":["claude","codex","pi"],"cli_order":["claude","codex"]}}}
```

`setup` is the completion date; `mode` is `guided` or `auto`; `clis` is installed inventory, whereas `cli_order` permits attempts. `native_agent: none` does not disable native Codex/built-in delegation that needs no named agent. Add a `cyber` object to this harness entry containing the specialist inventory and role status from `references/cyber.md`; use an empty candidate list when none were observed. Discovery is not authorisation to activate the profile or enable provider access.

Create `config.json` without overwriting a file another session just created. Re-read and parse the saved JSON, checking family keys, rank, boolean update preference and this harness entry. If persistence is blocked, keep settings in session and disclose it; do not claim saved setup or silently overwrite a bad config.

Tell the user once, in at most three lines, what was saved and that editing `config.json` changes preferences or removing it deliberately reruns setup. Then run the requested consultation, inferring intent from its prompt even in a fresh chat. Do not repeat the interview in later contexts.
<|iq-advisor:setup_save_end|>
