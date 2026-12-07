# skills

Agent skills by wb1936. Each skill is a plain folder under `skills/<name>/` with a `SKILL.md`, following the open [Agent Skills](https://agentskills.io) format, so it works in Claude Code, Codex, Pi and other harnesses that load skills.

## Catalog

| Skill | What it does |
|---|---|
| [`iq-advisor`](skills/iq-advisor/) | Asks a stronger model for read-only direction, planning and goal-alignment advice while the current agent keeps executing. |

## Install

With the skills CLI:

```sh
npx skills add wb1936/skills
```

As a Claude Code plugin:

```text
/plugin marketplace add wb1936/skills
/plugin install wb1936-skills@wb1936-skills
```

Or copy a folder from `skills/` into your harness's skills directory.

Skills keep their own state (for example `config.json`) next to `SKILL.md` after first use. Updating replaces the skill files; back up that state first if your installer overwrites the folder.

## Development

```sh
npm install
npm test
```

Tests live in `tests/<skill>/`: static document checks plus trace evals that score a recorded consultation. They run offline except the live checks (CLI `--help`, Pi loader), which skip when the binary or loader is absent.

## License

[MIT](LICENSE)
