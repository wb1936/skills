# Transport details and route cache

Read only the section needed by `SKILL.md`: discovery for a new harness, the selected transport before launch, or cache/logging when reusing or saving outcomes. Cyber/Daybreak/Mythos selections additionally require the specialist section in this package's `references/cyber.md`; ordinary transport success is not proof of specialist access. These recipes do not override host permissions, model selection or the rank's effort requirement.

<|iq-advisor:route_discovery_start|>
## Discover this harness

For a saved config without this harness entry, inspect session metadata, native delegation capabilities, installed CLIs and recent-use hints (metadata only). Use canonical keys `pi`, `claude-code`, `codex`, `cursor`, `gemini-cli`, `opencode`, `omp`, `grok`; use the actual host's name for another harness.

Look up `claude`, `codex`, `gemini`, `grok`, `pi`, `opencode`, `omp`, `cursor-agent` in one shell batch. Bash uses `command -v NAME` then `NAME.cmd`; PowerShell uses `Get-Command`. Recent top-level mtimes under each harness's home folder suggest use, not authentication. Do not open credentials or session text. Include a safe current-harness CLI; exclude Pi CLI inside Pi. Record observed installed CLIs in `clis`; detected `cli_order` prefers recently used ones and retains own-family CLIs with unknown recency.

Use the host's native registry, not another CLI process, to list exact models/providers. Filter providers for the actual selected tier; absence from truncated output is unknown. Default order is the session's working provider when it lists the model, then `anthropic` for Claude, `openai` → `openai-codex` for GPT, `google` for Gemini, `xai` for explicitly selected Grok, then other exact-model providers. These are preferences, not evidence of login or billing. Keep at most three providers per family and attempt at most two for a selected model.

For Pi/Claude Code check this package's named role at the resolved user-agent root and its read-only controls. Record `installed` or `missing`; for native tools needing no named role record `none`. Add only this harness entry to the saved config, without installing or changing global preferences. If it cannot be saved, keep the entry in session.
<|iq-advisor:route_discovery_end|>

<|iq-advisor:route_native_start|>
## Native subagent

This is always the first rung (see `SKILL.md` routing step 2): try it before any CLI, even when a CLI success is cached or `native_agent` is `none`. Use the current host's live delegation schema; no invented launch fields. Check capability/tool restrictions once per session and retain them for cached launches. A stored `installed` status is a hint, not proof that the current role is safe or executable. An unavailable role/capability skips this rung; an actual blocked launch follows host failure rules.

This package owns [Pi](../agents/pi.md) and [Claude Code](../agents/claude-code.md) definitions. Do not substitute another skill's role or a shell-enabled writer. Preserve needed provider-extension discovery without adding advisor tools.

### Pi

In Pi the native rung reaches every family in the registry (Claude, GPT, Gemini, Grok) by exact `provider/model:EFFORT` (the rank's effort: `medium` for `-1`, `high` for `-2`), so a CLI is only for a terminal native failure. Discover with `subagent({ action: "list", options: { capabilities: true } })` and `subagent({ action: "models" })`. Require the user-scoped `iq-advisor` with fresh context and only `read, grep, find, ls`. Match the exact registered `provider/model`; do not assume similarly spelled ids or context/billing variants are interchangeable. Pin `:medium` or `:high` per rank, not a dispatch field called `thinking`. Example—replace model, task and target directory:

```json
{
  "agent": "iq-advisor",
  "model": "anthropic/claude-fable-5-2:medium",
  "async": true,
  "worktree": false,
  "output": false,
  "options": { "agentScope": "user", "context": "fresh", "mission": false },
  "cwd": "<target-directory>",
  "task": "<self-contained read-only advisor brief>"
}
```

Follow the host's workflow shape. Yield for async completion; do not sleep, poll or call `bg_wait` merely for a native wake. Inside Pi, never run Pi CLI, including `pi --list-models`.

### Claude Code

Use `Agent`, `subagent_type: iq-advisor`, with the self-contained prompt, only when the installed definition pins **both** the selected model and the rank's `effort` with `Read, Glob, Grep`. Do not override only its model and assume effort. The bundled definition's pin is a snapshot; if it differs from the target (including Opus `-2`), skip native and use the eligible Claude CLI rung. Do not change the installed role during a consultation. Other model families require another transport.

### Codex and other hosts

Inspect native spawn capabilities for exact model and effort selection. Codex's native route cannot select Claude. Use exposed read-only controls when available, otherwise the prompt prohibition and disclose its weaker enforcement. `native_agent: none` is not a ban on built-in delegation. Skip a route unable to request the rank's effort; do not invent flags or fuzzy model overrides.
<|iq-advisor:route_native_end|>

<|iq-advisor:route_cli_start|>
## CLI consultation

Only use CLIs permitted by `cli_order`: own-family CLI first, then other capable harnesses in saved order. An isolated read-only Claude Code CLI inside Claude Code or Codex CLI inside Codex remains eligible. No Pi CLI inside Pi, duplicate live attempt or repeated model/route pair. Respect explicit user provider/billing choices; never create credentials or enable extra paid usage.

Check installed help on first relevant use unless a fresh successful recipe still applies. The shapes below come from the existing package/local help; they are not a claim of successful inference on every host. Use only a shape whose exact model, the rank's effort and read-only controls can be established (the table's `high` / `--effort high` / `"high"` / `:high` values below are for rank `-2` and Cyber; use `medium` for rank `-1`):

| CLI | Required shape/controls |
|---|---|
| Claude Code | `claude -p --model MODEL --effort high --tools Read,Glob,Grep --disallowedTools Edit Write NotebookEdit Agent Bash --setting-sources "" --strict-mcp-config --mcp-config '{"mcpServers":{}}' --output-format text -` |
| Codex | `codex exec --cd DIR --skip-git-repo-check --ignore-user-config -c 'windows.sandbox="unelevated"' --sandbox read-only --color never -m MODEL -c 'model_reasoning_effort="high"' -o OUT -` |
| Grok, explicit selector only | `grok -m MODEL --reasoning-effort high --permission-mode plan --prompt-file BRIEF_FILE`; verify plan mode prevents mutations/nested agents. |
| Pi, from another harness only | `pi -p --no-session --no-tools --tools read,grep,find,ls --no-mcp --no-skills --model PROVIDER/MODEL:high`; verify extension tools remain outside the allowlist. Provider extensions may still be needed. |
| OpenCode | `opencode run -m PROVIDER/MODEL --variant high --agent plan`; inspect installed plan-role permissions, MCP and external tools before declaring it read-only. |
| OMP | `omp -p --no-session --tools read,grep,find,ls --thinking high --model PROVIDER/MODEL`; verify effective tool/MCP restrictions. |
| Gemini CLI / another harness | No verified `high`-selection recipe is bundled. Use only after installed help/documentation establishes exact `high` selection and read-only controls; otherwise skip it. Default effort is not high verification. |

Replace `MODEL`, `PROVIDER`, `DIR`, `OUT`, `BRIEF_FILE` with the actual selection, target directory and fresh temporary artifacts. Never pass those literal placeholders. Send the brief over stdin or a file where supported, not through shell interpolation. For CLIs with no final-output flag, capture stdout to a fresh file and distinguish the final response from logs.

Bash example for Claude Code (replace the model and brief):

```bash
bin="$(command -v claude || command -v claude.cmd)"
out="$(mktemp)"
"$bin" -p --model claude-fable-5-2 --effort high \
  --tools Read,Glob,Grep --disallowedTools Edit Write NotebookEdit Agent Bash \
  --setting-sources "" --strict-mcp-config --mcp-config '{"mcpServers":{}}' \
  --output-format text - <<'BRIEF_EOF' > "$out"
<self-contained read-only advisor brief>
BRIEF_EOF
status=$?
printf 'advisor_exit=%s\nadvisor_output=%s\n' "$status" "$out"
```

PowerShell example for Codex (replace the model and brief):

```powershell
$bin = Get-Command codex,codex.cmd,codex.exe -CommandType Application -ErrorAction SilentlyContinue |
  Select-Object -First 1 -ExpandProperty Source
$out = [System.IO.Path]::GetTempFileName()
$brief = @'
<self-contained read-only advisor brief>
'@
$cliArgs = @('exec', '--cd', $PWD.Path, '--skip-git-repo-check', '--ignore-user-config',
  '--config', 'windows.sandbox="unelevated"', '--sandbox', 'read-only', '--color', 'never',
  '--model', 'gpt-6.2-astra', '--config', 'model_reasoning_effort="high"',
  '--output-last-message', $out, '-')
$brief | & $bin @cliArgs 1> $null
$status = $LASTEXITCODE
"advisor_exit=$status"; "advisor_output=$out"
```

Do not weaken the tool allowlist or isolation flags. On Windows, the existing Codex recipe uses `windows.sandbox="unelevated"` with ignored user config; do not switch to an elevated sandbox to get past a failure. Do not add unsupported `--ask-for-approval` to `codex exec`.

Wait for the exact process; use host-managed background execution if per-call shell waits are bounded. A live process is not a failure. Require exit 0 and a substantive fresh final answer collected with the native read tool, not shell printing. Keep needed failure evidence; optional cleanup targets only consultation-owned files under host action-review rules.
<|iq-advisor:route_cli_end|>

<|iq-advisor:route_cache_start|>
## Cache and outcome log

The executor appends JSON lines to `routes.jsonl` next to `SKILL.md`; no advisor writes it. Example metadata, not a command to execute:

```json
{"date":"2026-11-10","harness":"pi","family":"claude","rank":1,"model":"claude-fable-5-2","route":"native:anthropic","effort":"high","result":"ok","launch":"subagent agent=iq-advisor model=anthropic/claude-fable-5-2:high"}
```

Fields: `date` is the attempt day (`YYYY-MM-DD`); `harness`/`family` use canonical keys; `model` is exact; `rank` is `1`/`2`, or `null` for an exact model not in the tier table; `route` is `native:PROVIDER` or `cli:NAME`; `effort` is `medium` or `high` per rank; `result` is `ok`/`fail`. For success, `launch` describes the verified call shape without prompt or temporary paths. For failure, `reason` holds a short redacted error. A native route that has no provider id may use its host name after `native:`. Specialist outcomes additionally carry `profile: "cyber"`, `logical_model` and `program` (null for Mythos); use `rank: null`. These fields participate in matching, so ordinary and specialist successes never share a cache identity.

Ignore malformed lines and unknown fields; never evaluate cached text. Match harness, selected model/rank, route and any pinned provider. Use the **newest outcome per pair**, not merely the newest success. A failure masks an older success. Success/failure hints are fresh for 7 days; older successes need light discovery, older failures no longer suppress attempts. Future/invalid dates are not freshness evidence.

Fresh success may bypass discovery, not the exact-model/effort/read-only or current-config checks. Changed rankings and excluded CLIs/providers invalidate matching older routes. A recent eligible failure is skipped while other routes remain; do not launch an unapproved provider because it once worked.

Append only actual terminal outcomes, not cancellations, refusals, gate blocks or attempts that never started. Use no secrets, account identifiers, full briefs or commands supplied by the advisor. If the log exceeds 60 lines, keep the newest line per harness/model/route; preserve needed metadata and follow host write-review rules. Logging failure is nonfatal.
<|iq-advisor:route_cache_end|>
