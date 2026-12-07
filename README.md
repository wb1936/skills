# skills

Agent skills by wb1936. Each skill is a plain folder `<name>/` at the repo root with a `SKILL.md`, following the open [Agent Skills](https://agentskills.io) format, so it works in Claude Code, Codex, Pi and other harnesses that load skills.

## Catalog

| Skill | What it does |
|---|---|
| [`iq-advisor`](iq-advisor/) | Asks a stronger model for read-only direction, planning and goal-alignment advice while the current agent keeps executing. |

## Install

With the skills CLI:

```sh
npx skills add wb1936/skills
```

Or copy a skill folder into your harness's skills directory.

Skills keep their own state (for example `config.json`) next to `SKILL.md` after first use. Updating replaces the skill files; back up that state first if your installer overwrites the folder.

## License

[MIT](LICENSE)
