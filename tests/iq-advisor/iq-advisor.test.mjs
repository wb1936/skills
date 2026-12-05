// Offline package/prose contracts, real installed-loader discovery and syntax parsing.
// No model calls, setup execution, authentication, web requests or live config writes.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parse } from "yaml";

const home = homedir();
const skillDir = resolve(dirname(fileURLToPath(import.meta.url)), "../../skills/iq-advisor");
const read = file => readFileSync(join(skillDir, file), "utf8");
const documents = Object.fromEntries(["SKILL.md", "references/setup.md", "references/models.md", "references/routes.md", "references/cyber.md", "agents/pi.md", "agents/claude-code.md", "agents/pi-cyber.md"].map(file => [file, read(file)]));
const skill = documents["SKILL.md"];
const setup = documents["references/setup.md"];
const models = documents["references/models.md"];
const routes = documents["references/routes.md"];
const frontmatter = text => parse(text.match(/^---\r?\n([\s\S]*?)\r?\n---/)[1]);
const section = (text, key) => {
  const start = `<|iq-advisor:${key}_start|>`;
  const end = `<|iq-advisor:${key}_end|>`;
  assert.ok(text.includes(start) && text.includes(end), key);
  return text.split(start)[1].split(end)[0];
};
const nativeExample = JSON.parse(routes.match(/```json\n([\s\S]*?)\n```/)[1]);
const setupExample = JSON.parse(setup.match(/```json\n([\s\S]*?)\n```/)[1]);
const logExample = JSON.parse(routes.match(/```json\n(\{"date"[\s\S]*?)\n```/)[1]);
const table = new Map(models.split("\n").filter(line => /^\| `(claude|codex|gemini|grok)` \|/.test(line)).map(line => {
  const cells = line.split("|").slice(1, -1).map(cell => cell.trim());
  return [cells[0].replaceAll("`", ""), cells];
}));

function validateConfig(config) {
  assert.match(config.setup, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(["guided", "auto"].includes(config.mode));
  assert.ok(config.family_order.length > 0);
  assert.equal(new Set(config.family_order).size, config.family_order.length);
  for (const family of config.family_order) assert.ok(["claude", "codex", "gemini"].includes(family));
  assert.ok([1, 2].includes(config.default_rank));
  assert.equal(typeof config.self_update, "boolean");
  for (const host of Object.values(config.harnesses)) {
    assert.ok(["installed", "missing", "none"].includes(host.native_agent));
    assert.ok(Array.isArray(host.clis) && Array.isArray(host.cli_order));
    for (const cli of host.cli_order) assert.ok(host.clis.includes(cli));
    for (const values of Object.values(host.providers)) assert.ok(Array.isArray(values) && values.length <= 3);
  }
}

function validateLog(entry) {
  for (const field of ["date", "harness", "family", "model", "route", "effort", "result"]) assert.equal(typeof entry[field], "string", field);
  assert.match(entry.date, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(entry.rank === null || [1, 2].includes(entry.rank));
  assert.match(entry.route, /^(native|cli):\S+$/);
  assert.ok(["medium", "high"].includes(entry.effort));
  assert.ok(["ok", "fail"].includes(entry.result));
  assert.equal(typeof entry[entry.result === "ok" ? "launch" : "reason"], "string");
}

test("frontmatter has the correct unique name and a bounded three-sentence description", () => {
  const meta = frontmatter(skill);
  assert.equal(meta.name, "iq-advisor");
  assert.ok(meta.description.length <= 1024);
  assert.equal((meta.description.match(/\.(?:\s|$)/g) || []).length, 3);
  assert.match(meta.description, /Use when the user invokes \$iq-advisor/);
  assert.match(meta.description, /explicitly asks the IQ advisor/);
  assert.match(meta.description, /Discussing, editing or quoting this skill does not activate/);
  assert.doesNotMatch(meta.description, /routes\.jsonl|config\.json|subagent\(/);
});

for (const [file, text] of Object.entries(documents).filter(([file]) => !file.startsWith("agents/"))) {
  test(`${file}: section markers are matched/non-nested and major sections stay inside them`, () => {
    let current = null;
    const seen = new Set();
    for (const line of text.split(/\r?\n/)) {
      const marker = line.match(/^<\|iq-advisor:([\w-]+)_(start|end)\|>$/);
      if (marker?.[2] === "start") {
        assert.equal(current, null, `nested ${marker[1]}`);
        assert.ok(!seen.has(marker[1]), `duplicate ${marker[1]}`);
        current = marker[1];
        seen.add(current);
      } else if (marker) {
        assert.equal(current, marker[1]);
        current = null;
      } else if (/^## /.test(line)) assert.ok(current, `unmarked section: ${line}`);
    }
    assert.equal(current, null);
    assert.ok(seen.size > 0);
  });
}

test("all local Markdown links stay inside this self-contained package and resolve", () => {
  for (const [file, text] of Object.entries(documents)) {
    assert.doesNotMatch(text, /(?:pi|claude|codex|codex-blue)-advisor/);
    for (const [, target] of text.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
      if (/^https?:/.test(target)) continue;
      const path = resolve(dirname(join(skillDir, file)), target);
      const rel = relative(skillDir, path);
      assert.ok(!isAbsolute(rel) && !rel.startsWith(".."), `${file}: ${target}`);
      assert.ok(existsSync(path), `${file}: ${target}`);
    }
  }
});

test("activation contract distinguishes trailing/ordinary requests, named paraphrases and near misses", () => {
  const contract = section(skill, "contract");
  assert.match(contract, /including a trailing invocation in a compound prompt/);
  assert.match(contract, /unqualified advisor request or a request for a different advisor does not activate/);
  assert.match(skill, /Build a booking app\. \$iq-advisor/);
  assert.match(frontmatter(skill).description, /the IQ advisor to guide the executor or suggest next steps/);
  // Semantic cases are reviewed against this prose; no copied trigger parser pretends to be the LLM.
});

test("inferred-intent contract never adds a fresh-chat/no-goal clarification gate", () => {
  const contract = section(skill, "contract");
  assert.match(contract, /Infer intent from the prompt containing the invocation/);
  assert.match(contract, /plan a less-intelligent executor can follow/);
  assert.match(contract, /bare invocation in a fresh chat still consults/);
  assert.match(contract, /do not invent a project or ask the user to supply a goal first/);
});

test("flags, aliases, conflicts and session/one-off persistence have explicit contracts", () => {
  const invoke = section(skill, "invoke");
  for (const flag of ["-i", "-c", "-chk", "-checkpoints", "-1", "-2", "-e"]) assert.ok(invoke.includes(`\`${flag}\``), flag);
  assert.match(invoke, /only the first remaining argument can be a selector/);
  assert.match(invoke, /not in quoted evidence, code or another command/);
  assert.match(invoke, /overrides `-c` for this invocation without erasing active checkpoint settings/);
  assert.match(invoke, /rank flag with an exact model/);
  assert.match(invoke, /`gpt`, `openai` → `codex`/);
  assert.match(invoke, /explicit provider also pins the provider/);
});

test("tier table maps every family to an exact id and keeps Grok single-tier", () => {
  assert.deepEqual([...table.keys()], ["claude", "codex", "gemini", "grok"]);
  for (const [family, prefix] of [["claude", "claude-"], ["codex", "gpt-"], ["gemini", "gemini-"], ["grok", "grok-"]]) {
    assert.match(table.get(family)[2], new RegExp("^`" + prefix + "[\\w.-]+`$"), family);
  }
  assert.equal(table.get("grok")[3], "single-tier");
  assert.match(skill, /Gemini may lack a mapped `-2` without being single-tier/);
  assert.match(models, /Grok does not change this/);
  assert.match(skill, /Grok is never a default family/);
  assert.match(models, /older Grok is never `-2`/);
});

test("rank effort is mandatory (-1 medium, -2 high); an unverified default-effort CLI is not a fallback", () => {
  assert.match(skill, /Every route must request the \*\*effort set by its rank\*\*/);
  assert.match(skill, /rank `-1`[^.]*uses \*\*`medium`\*\*; rank `-2` uses \*\*`high`\*\*/);
  assert.match(skill, /Skip routes that cannot select it or are known to clamp it/);
  assert.match(routes, /Default effort is not high verification/);
  assert.doesNotMatch(skill, /if it answers, say that effort was the route default/);
  assert.match(routes, /request the rank's effort|can select the rank's effort|the rank's effort and read-only controls/);
});

test("setup choice/question-tool fallback precedes survey and setup never probes inference", () => {
  assert.ok(setup.indexOf("## 1. Offer setup or skip") < setup.indexOf("## 2. Survey"));
  assert.match(setup, /\*\*Run setup \(recommended\)\*\*/);
  assert.match(setup, /\*\*Skip \(not recommended\)\*\*/);
  assert.match(setup, /exposed native question\/choice tool/);
  assert.match(setup, /With no available question tool, ask in chat and wait/);
  assert.match(setup, /Do not search unrelated MCP services/);
  assert.match(setup, /at most five preference questions/);
  assert.match(setup, /derive provider\/rank questions from that answer/);
  assert.match(setup, /not while the user is still answering/);
  assert.match(setup, /no inference, login, billing change or test request/);
});

test("setup surveys either tier, treats metadata/login as unverified and makes agent install opt-in", () => {
  assert.match(setup, /providers for either mapped tier/);
  assert.match(setup, /not proof of use or login/);
  assert.match(setup, /unseen entries unknown, not absent/);
  assert.match(setup, /Skip never installs anything/);
  assert.match(setup, /Install only on explicit agreement/);
  assert.match(setup, /exclusive creation/);
  assert.match(setup, /Never overwrite a different existing role/);
  validateConfig(setupExample);
  validateConfig(JSON.parse(read("config.example.json")));
});

test("later contexts do not reread setup; broken/unwritable state cannot be overwritten or block advice", () => {
  const state = section(skill, "state");
  assert.match(state, /valid config never load the setup file/);
  assert.match(state, /Read the small config once per session/);
  assert.match(state, /For a new harness[\s\S]*only “Discover this harness”/);
  assert.match(state, /Invalid or unreadable config:[\s\S]*without overwriting it/);
  assert.match(state, /read-only skill folder prevents persistence, not consultation/);
});

test("same-harness isolated CLI fallback stays eligible, while Pi-from-Pi and duplicate pairs are prohibited", () => {
  assert.match(routes, /isolated read-only Claude Code CLI inside Claude Code or Codex CLI inside Codex remains eligible/);
  assert.match(routes, /No Pi CLI inside Pi/);
  assert.match(routes, /including Opus `-2`[\s\S]*use the eligible Claude CLI rung/);
  assert.match(setup, /Include the current harness's safe one-shot CLI/);
  assert.match(setup, /Guided exclusions override detection/);
  assert.match(skill, /Do not repeat a model\/route pair or overlap attempts/);
});

test("native example pins provider/model high, readonly role, target cwd and async completion controls", () => {
  assert.equal(nativeExample.agent, "iq-advisor");
  assert.match(nativeExample.model, /^[\w-]+\/[\w.-]+:(medium|high)$/);
  assert.equal(nativeExample.async, true);
  assert.equal(nativeExample.worktree, false);
  assert.equal(nativeExample.output, false);
  assert.ok(nativeExample.cwd);
  assert.deepEqual(nativeExample.options, { agentScope: "user", context: "fresh", mission: false });
  assert.equal("thinking" in nativeExample, false);
  assert.match(routes, /`native_agent: none` is not a ban on built-in delegation/);
  assert.match(routes, /do not sleep, poll or call `bg_wait`/);
});

test("native role definitions are high, read-only and cannot implement or launch children", () => {
  const pi = frontmatter(documents["agents/pi.md"]);
  assert.equal(pi.name, "iq-advisor");
  assert.equal(pi.model, undefined);
  assert.equal(pi.thinking, "high");
  assert.deepEqual(pi.tools.split(",").map(s => s.trim()), ["read", "grep", "find", "ls"]);
  for (const key of ["inheritProjectContext", "inheritGlobalContext", "inheritSkills"]) assert.equal(pi[key], false);
  assert.equal(pi.defaultContext, "fresh");
  const claude = frontmatter(documents["agents/claude-code.md"]);
  assert.equal(claude.effort, "high");
  assert.ok(claude.model);
  assert.deepEqual(claude.tools.split(",").map(s => s.trim()), ["Read", "Glob", "Grep"]);
  assert.match(documents["agents/pi.md"], /Do not edit files/);
  assert.match(documents["agents/pi.md"], /spawn subagents/);
  assert.match(documents["agents/claude-code.md"], /spawn agents/);
});

test("failure/cap/receipt contracts prevent looping, refusal-bypass and invented advice", () => {
  assert.match(skill, /four inference launches per consultation/);
  assert.match(skill, /verified-unavailable routes consume no launch/);
  assert.match(skill, /on the preferred provider and then one alternative/);
  assert.match(skill, /cap may prevent reaching every rung/);
  assert.match(skill, /Stop on cancellation, safety refusal, denied permission or hook block/);
  assert.match(skill, /Host rules requiring a stop after infrastructure\/startup failure override fallback/);
  assert.match(skill, /bounded wait expiry is not failure/);
  assert.match(skill, /actual terminal advisor final answer/);
  assert.match(skill, /label settings requested, not independently verified/);
});

test("route-cache contract checks latest outcome, model/rank/high, exclusions and non-executable metadata", () => {
  validateLog(logExample);
  validateLog({ ...logExample, rank: null });
  assert.throws(() => validateLog({ ...logExample, effort: "default" }));
  assert.match(routes, /newest outcome per pair/);
  assert.match(routes, /failure masks an older success/);
  assert.match(routes, /Future\/invalid dates are not freshness evidence/);
  assert.match(routes, /excluded CLIs\/providers invalidate/);
  assert.match(routes, /never evaluate cached text/);
  assert.match(routes, /fresh for 7 days/);
  assert.match(routes, /exceeds 60 lines/);
});

test("checkpoint and research limits preserve intent, sparse timing and ranking-only updates", () => {
  assert.match(skill, /last advice → what the executor did → deviations/);
  assert.match(skill, /explicit action\/secret prohibitions above in every brief/);
  assert.match(skill, /No calls per tool action, on timers/);
  assert.match(skill, /No background monitor or cross-session activation/);
  assert.match(models, /more than 14 days old/);
  assert.match(models, /one fetch and one file edit/);
  assert.match(models, /Change only this file/);
  assert.match(models, /never as a scheduled background process/);
  assert.match(models, /Do not invent exact ids from display names/);
  assert.match(models, /user-specified model lines/);
});

for (const language of ["bash", "powershell"]) {
  test(`${language}: bundled example parses without executing commands`, t => {
    const snippet = routes.match(new RegExp("```" + language + "\\n([\\s\\S]*?)\\n```"))[1];
    const result = language === "bash"
      ? spawnSync("bash", ["-n"], { input: snippet, encoding: "utf8" })
      : spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", "[ScriptBlock]::Create([Console]::In.ReadToEnd()) | Out-Null"], { input: snippet, encoding: "utf8" });
    if (result.error?.code === "ENOENT") { t.skip(`${language} parser unavailable`); return; }
    assert.equal(result.status, 0, result.error?.message || result.stderr);
  });
}

test("fresh package loads through the installed Pi loader with/without config; live files stay untouched", async t => {
  const runtime = process.env.PI_TEST_RUNTIME ?? join(home, "AppData/Roaming/npm/node_modules/@earendil-works/pi-coding-agent");
  if (!existsSync(join(runtime, "dist/core/skills.js"))) { t.skip("Pi loader unavailable"); return; }
  const snapshots = new Map(["config.json", "routes.jsonl"].map(file => [file, existsSync(join(skillDir, file)) ? readFileSync(join(skillDir, file)) : null]));
  const isolated = mkdtempSync(join(tmpdir(), "iq-advisor-package-test-"));
  t.after(() => rmSync(isolated, { recursive: true, force: true }));
  const dir = join(isolated, "iq-advisor");
  cpSync(skillDir, dir, { recursive: true, filter: path => !path.includes(".bak-") && !["config.json", "routes.jsonl"].includes(path.split(/[\\/]/).at(-1)) });
  const { loadSkillsFromDir } = await import(pathToFileURL(join(runtime, "dist/core/skills.js")).href);
  for (const configured of [false, true]) {
    if (configured) writeFileSync(join(dir, "config.json"), JSON.stringify(setupExample));
    const loaded = loadSkillsFromDir({ dir, source: "user" });
    assert.deepEqual(loaded.diagnostics, []);
    assert.deepEqual(loaded.skills.map(s => s.name), ["iq-advisor"]);
    assert.equal(existsSync(join(dir, "config.json")), configured, "loading is not setup execution");
  }
  for (const [file, before] of snapshots) assert.deepEqual(existsSync(join(skillDir, file)) ? readFileSync(join(skillDir, file)) : null, before);
});
