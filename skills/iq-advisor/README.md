# iq-advisor

An agent skill that asks a stronger model for read-only direction, planning and goal-alignment advice while the current agent stays the executor. It works in Pi, Claude Code, Codex and other hosts that load `SKILL.md` skills.

```text
$iq-advisor                          # consult with the default chain
$iq-advisor claude -2 Critique the migration plan.
$iq-advisor -c Keep this implementation aligned.   # consult now and at later checkpoints
```

See [SKILL.md](SKILL.md) for every selector and flag.

## What it does

- Picks a model by family (`codex`, `claude`, `gemini`, explicit `grok`) and rank: `-1` is the top tier at `medium` effort, `-2` the next tier at `high`.
- Tries the host's own subagent first, then an isolated read-only CLI, and records which route worked in `routes.jsonl`.
- Keeps the advisor read-only: no edits, shell, commits, messages, payments or child agents. Advice never grants permission.
- Optional `cyber` mode routes to security-specialist models the user already has access to. It never grants that access.

## Setup

Install it with the repository's [install instructions](../../README.md#install). On first use the skill offers a short setup and writes `config.json` next to `SKILL.md` (see [config.example.json](config.example.json)). Setup can also install the bundled read-only agent roles in [agents/](agents/), but only if you agree.

## Model table

[references/models.md](references/models.md) holds a snapshot of the models used per family and rank. With `self_update: true` the skill refreshes it at most every 14 days. Edit the table to use other models.
