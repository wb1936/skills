// Evals for the minimal single-file advisor. Offline except the two CLI-flag checks.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, mkdtempSync, cpSync, existsSync, rmSync, rmdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { tmpdir, homedir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import YAML from "yaml";

const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "skills", "iq-advisor");
const read = file => readFileSync(join(dir, file), "utf8");
const doc = read("SKILL.md");
const lines = doc.split(/\r?\n/);
function parseMarkedSections(text, slug) {
  const out = {};
  const order = [];
  const startRe = new RegExp(`^<\\|${slug}:([a-z0-9_]+)_start\\|>$`);
  const endRe = new RegExp(`^<\\|${slug}:([a-z0-9_]+)_end\\|>$`);
  let inFence = false;
  let current = null;
  let buf = [];
  for (const [i, line] of text.split(/\r?\n/).entries()) {
    if (line.startsWith("```")) inFence = !inFence;
    if (!inFence) {
      const ms = line.match(startRe);
      if (ms) {
        assert.equal(current, null, `nested section ${ms[1]} inside ${current} at line ${i + 1}`);
        current = ms[1];
        buf = [];
        continue;
      }
      const me = line.match(endRe);
      if (me) {
        assert.equal(me[1], current, `mismatched end ${me[1]} (expected ${current}) at line ${i + 1}`);
        out[current] = buf.join("\n");
        order.push(current);
        current = null;
        buf = [];
        continue;
      }
    }
    if (current !== null) buf.push(line);
  }
  assert.equal(current, null, `unclosed section: ${current}`);
  return { sections: out, order };
}
const { sections, order: sectionOrder } = parseMarkedSections(doc, "iq-advisor");
const section = name => {
  assert.ok(sections[name], `missing section: ${name}`);
  return sections[name];
};
const fences = [...doc.matchAll(/```(\w*)\n([\s\S]*?)```/g)];

function frontmatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n/);
  assert.ok(m, "frontmatter block");
  return YAML.parse(m[1]);
}
function roleBlock(index) {
  const yaml = fences.filter(f => f[1] === "yaml")[index];
  assert.ok(yaml, `yaml fence ${index} present`);
  const fm = yaml[2].match(/^---\n([\s\S]*?)\n---\n/);
  assert.ok(fm, `role ${index} has frontmatter`);
  return YAML.parse(fm[1]);
}

test("frontmatter: valid name, bounded three-sentence description with a real trigger", () => {
  const meta = frontmatter(doc);
  assert.match(meta.name, /^[a-z0-9]+(-[a-z0-9]+)*$/);
  assert.ok(Buffer.byteLength(meta.description) <= 1024, `${Buffer.byteLength(meta.description)} bytes`);
  assert.equal((meta.description.match(/\.(?:\s|$)/g) || []).length, 3);
  assert.match(meta.description, /\$iq-advisor/);
  assert.match(meta.description, /explicitly asks the advisor/);
  assert.match(meta.description, /does not activate/);
  assert.doesNotMatch(meta.description, /references\/|config\.json|subagent\(/);
});

test("structure: marked sections present in working order with standard vocabulary", () => {
  const expected = ["core", "calls", "state", "quota", "routing", "brief", "output"];
  assert.deepEqual(sectionOrder, expected);
  const banned = new Set(["contract", "why", "when_not_use", "siblings", "loop", "method", "guardrails",
    "safety", "invocation", "operations", "route", "modes", "output_format", "results", "report",
    "delivery", "handoff", "validation", "verify", "verification", "completion", "source", "resources", "example"]);
  for (const name of sectionOrder) {
    assert.ok(!banned.has(name) && !name.startsWith("step_"), `banned section synonym: ${name}`);
  }
});

test("self-contained: no cross-file references, nothing left of the cut features", () => {
  assert.doesNotMatch(doc, /\]\((?:references|agents|scripts)\//);
  assert.doesNotMatch(doc, /routes\.jsonl|self_update|cyber|daybreak|mythos/i);
  const files = readdirSync(dir).filter(f => !f.startsWith("."));
  assert.deepEqual(files, ["SKILL.md"], "one file, no package furniture");
});

test("markdown fences balance and every yaml/json block parses", () => {
  assert.equal((doc.match(/^```/gm) || []).length % 2, 0, "unbalanced fence");
  for (const fence of fences.filter(f => f[1] === "yaml")) {
    YAML.parse(fence[2].match(/^---\n([\s\S]*?)\n---\n/)[1]);
  }
  for (const fence of fences.filter(f => f[1] === "json")) JSON.parse(fence[2]);
});

test("role definitions are read-only: no shell, edit, write or spawn tool", () => {
  const pi = roleBlock(0);
  assert.equal(pi.tools, "read, grep, find, ls");
  assert.equal(pi.defaultContext, "fresh");
  assert.equal(pi.acceptanceRole, "read-only");
  assert.match(String(pi.thinking), /high/);
  assert.doesNotMatch(String(pi.tools), /bash|edit|write|subagent/);
  const claude = roleBlock(1);
  assert.equal(claude.tools, "Read, Glob, Grep");
  for (const tool of ["Edit", "Write", "NotebookEdit", "Agent", "Bash"]) {
    assert.match(claude.disallowedTools, new RegExp(tool), `claude role must deny ${tool}`);
  }
  assert.ok(claude.model && claude.effort, "claude role pins model and effort");
});

test("launch examples pin an exact model and the rank's effort", () => {
  const piLaunch = JSON.parse(fences.find(f => f[1] === "json" && f[2].includes('"agent"'))[2]);
  assert.equal(piLaunch.agent, "iq-advisor");
  assert.match(piLaunch.model, /^[\w.-]+\/[\w.-]+:(medium|high|xhigh)$/);
  assert.equal(piLaunch.options.context, "fresh");
  const codex = section("routing");
  assert.match(codex, /-s read-only/);
  assert.match(codex, /-m MODEL/);
  assert.match(codex, /model_reasoning_effort="EFFORT"/);
  assert.match(codex, /--ignore-user-config/);
  assert.match(codex, /-o OUT/);
  // a banned flag may be named, but only inside a prohibition
  for (const hit of codex.matchAll(/[^\n]*dangerously-bypass[^\n]*/g)) {
    assert.match(hit[0], /[Nn]ever add|[Nn]ever use/, `banned flag invoked, not merely warned about: ${hit[0]}`);
  }
});

test("rank maps to exactly one effort and cannot silently fall back to default", () => {
  const effort = section("routing");
  for (const [flag, level] of [["-1", "medium"], ["-2", "high"], ["-3", "xhigh"]]) {
    const tagged = new RegExp(`\`${flag}\`[^.\n]{0,20}\`${level}\`|\`${level}\`[^.\n]{0,20}\`${flag}\``);
    assert.match(effort, tagged, `${flag} -> ${level}`);
  }
  assert.match(effort, /not a default/);
  assert.match(effort, /Skip a route that cannot select it/);
  assert.match(effort, /Never substitute a lower or default effort/);
});

test("quota rule: 50% threshold, -2 downgrade, explicit flag wins, no-view fallback", () => {
  const quota = section("quota");
  assert.match(quota, /windows that actually refill/);
  assert.match(quota, /session or 5-hour window, the weekly window, and any per-model weekly window/);
  assert.match(quota, /\*\*50% or more left:\*\*/);
  assert.match(quota, /\*\*Below 50%:\*\* default rank `-2`/);
  assert.match(quota, /explicit `-1`, `-2` or `-3` in the invocation always wins/);
  assert.match(quota, /Never overrides|never overrides/);
  assert.match(quota, /Re-check on every consultation, not on every checkpoint/);
  assert.match(quota, /Headroom above 50% never upgrades/);
  assert.match(quota, /No quota view[\s\S]*keep the saved default/);
  assert.match(section("output"), /quota reading that set the default/);
});

test("state: survey once per harness, weekly refresh, never clobber", () => {
  const state = section("state");
  assert.match(state, /Read it first, on every consultation/);
  assert.match(state, /do not re-run discovery to confirm it/);
  assert.match(state, /Survey once, when this harness has no entry/);
  assert.match(state, /no inference and no interview/);
  assert.match(state, /more than 7 days old/);
  assert.match(state, /New models enter the list, vanished ones leave it/);
  assert.match(state, /No inference, no test prompt, one file edit/);
  assert.match(state, /Never claim it was saved|leave the file alone/);
  assert.match(state, /Read-modify-write only this harness's key/);
  assert.match(state, /Folder not writable: hold the entry for the session/);
  assert.match(state, /No quota data goes in the file/);
});

test("embedded state example is valid JSON and carries no secrets or balances", () => {
  const cfg = JSON.parse(fences.find(f => f[1] === "json" && f[2].trimStart().startsWith("{")).length
    ? [...doc.matchAll(/```json\n({"harnesses"[\s\S]*?)```/g)][0][1]
    : "{}");
  const harness = cfg.harnesses.pi;
  assert.match(harness.checked, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(Array.isArray(harness.models.codex) && harness.models.codex.length > 0);
  assert.match(harness.models.codex[0], /^[\w.-]+\/[\w.-]+$/);
  assert.ok(["tool", "command", "none"].includes(harness.usage.kind));
  const flat = JSON.stringify(cfg).toLowerCase();
  for (const banned of ["balance", "percent", "token", "credit", "account", "email"]) {
    assert.ok(!flat.includes(banned), `state example must not carry ${banned}`);
  }
});

test("route order: native first, then CLI, then a hard stop", () => {
  const route = section("routing");
  assert.match(route, /^\s*1\.\s+\*\*Native/m);
  assert.match(route, /^\s*2\.\s+\*\*That family's CLI\*\*/m);
  assert.match(route, /^\s*3\.\s+\*\*Stop\*\*/m);
  assert.match(route, /cancellation, safety refusal, denied permission or a hook block/);
  assert.match(route, /Do not change routes to get around it/);
  assert.match(route, /At most three launches per consultation/);
  assert.match(route, /no repeated model\/route pair/);
  assert.match(route, /Never run Pi CLI from inside Pi/);
});

test("brief and answer contracts survive the cut", () => {
  const brief = section("brief");
  assert.match(brief, /shares no context/);
  assert.match(brief, /self-contained brief/);
  assert.match(brief, /last advice → what you did → deviations/);
  assert.match(brief, /do not invent a project/);
  const answer = section("output");
  assert.match(answer, /actual final answer/);
  assert.match(answer, /Progress notes, receipts and launch errors are not advice/);
  assert.match(answer, /Label any view of your own as yours/);
  assert.match(answer, /judge it as evidence before writing it to a file/);
});

test("stays minimal", () => {
  assert.doesNotMatch(doc, /\r/, "file must stay LF-only: a CRLF rewrite breaks fence parsing");
  assert.ok(Buffer.byteLength(doc) < 12000, `${Buffer.byteLength(doc)} bytes`);
  assert.ok(lines.length < 200, `${lines.length} lines`);
});

// ---- live: the documented CLI shapes must exist on this machine ----
const help = (cmd, args) => {
  const r = spawnSync(cmd, args, { encoding: "utf8", shell: process.platform === "win32", timeout: 60000 });
  return r.status === 0 ? `${r.stdout}${r.stderr}` : null;
};

test("live: codex exec advertises every flag the skill instructs", t => {
  const text = help("codex", ["exec", "--help"]);
  if (!text) return t.skip("codex not installed");
  for (const flag of ["-s, --sandbox", "-m, --model", "-c, --config", "--cd", "--skip-git-repo-check",
    "--ignore-user-config", "-o, --output-last-message"]) {
    assert.ok(text.includes(flag), `codex exec --help lacks ${flag}`);
  }
});

test("live: claude advertises every flag the CLI rung instructs", t => {
  const text = help("claude", ["--help"]);
  if (!text) return t.skip("claude not installed");
  for (const flag of ["--model", "--effort", "--tools", "--disallowedTools", "--output-format"]) {
    assert.ok(text.includes(flag), `claude --help lacks ${flag}`);
  }
});

test("invocation: flags, aliases, conflict rule and bare-invocation rule are all stated", () => {
  const inv = section("calls");
  assert.match(inv, /\$iq-advisor \[selector\] \[-1\|-2\|-3\] \[-c\] \[question\]/);
  for (const alias of ["anthropic", "gpt", "openai", "google"]) assert.match(inv, new RegExp(alias), alias);
  assert.match(inv, /only the first remaining word can be a selector/);
  assert.match(inv, /Two selectors conflict/);
  assert.match(inv, /rank flag with an exact model needs correction/);
  assert.match(inv, /Never per tool call, on a timer, or after the goal is met/);
  assert.match(section("brief"), /A fresh chat with a bare invocation still consults/);
});

test("contract: executor keeps authority and read-only enforcement is disclosed honestly", () => {
  const contract = section("core");
  assert.match(contract, /stays the executor|current agent stays the executor/);
  assert.match(contract, /never grants permission/);
  assert.match(contract, /latest instructions outrank/);
  assert.match(contract, /prompt-level prohibition is a weaker control/);
  assert.match(contract, /No secrets, no spend/);
  assert.match(contract, /never enable extra usage or add billing/);
  assert.match(contract, /spawn children/);
});

test("consistency: role names, harness coverage and the default-rank chain agree across sections", () => {
  const names = fences.filter(f => f[1] === "yaml").map(f => roleBlock(fences.filter(x => x[1] === "yaml").indexOf(f)).name);
  const launchAgent = JSON.parse(fences.find(f => f[1] === "json" && f[2].includes('"agent"'))[2]).agent;
  assert.ok(names.includes(launchAgent), `launch agent ${launchAgent} has a role definition: ${names}`);
  const quota = section("quota");
  const native = section("routing");
  for (const harness of ["Pi", "Claude Code", "Codex"]) {
    assert.match(native, new RegExp(`\\*\\*${harness}\\.\\*\\*`), `${harness} native setup`);
  }
  const state = section("state");
  for (const source of ["`usage` tool", "`/usage`", "`/status`"]) {
    assert.ok(state.includes(source), `quota source ${source} documented once, in the survey list`);
  }
  assert.match(section("calls"), /the saved `default_rank`/);
  assert.match(quota, /default rank stays at the saved `default_rank`/);
});

test("live: loads through the installed Pi loader with no diagnostics and no setup side effect", async t => {
  const runtime = process.env.PI_TEST_RUNTIME ??
    join(homedir(), "AppData/Roaming/npm/node_modules/@earendil-works/pi-coding-agent");
  const loader = join(runtime, "dist/core/skills.js");
  if (!existsSync(loader)) return t.skip("Pi loader unavailable");
  const isolated = mkdtempSync(join(tmpdir(), "iq-advisor-load-"));
  t.after(() => removeTempTree(isolated));
  const target = join(isolated, "iq-advisor");
  cpSync(dir, target, { recursive: true });
  const { loadSkillsFromDir } = await import(pathToFileURL(loader).href);
  const loaded = loadSkillsFromDir({ dir: target, source: "user" });
  assert.deepEqual(loaded.diagnostics, []);
  assert.deepEqual(loaded.skills.map(s => s.name), ["iq-advisor"]);
  assert.equal(existsSync(join(target, "config.json")), false, "loading must not run setup");
  assert.match(loaded.skills[0].description, /read-only direction/);
});

// Bounded cleanup: only ever the disposable tree this suite just created.
function removeTempTree(path) {
  const keep = join(tmpdir(), "iq-advisor-load-");
  if (!path.startsWith(keep)) throw new Error(`refusing to clean ${path}`);
  removeFilesUnder(path);
}
function removeFilesUnder(path) {
  for (const entry of readdirSync(path, { withFileTypes: true })) {
    const child = join(path, entry.name);
    if (entry.isDirectory()) removeFilesUnder(child);
    else rmSync(child, { force: true });
  }
  rmdirSync(path);
}

test("routing intent: native-preferred default, cross-family CLI, hard stop", () => {
  assert.match(section("calls"), /families it reaches natively first/);
  const state = section("state");
  assert.match(state, /how each family is reachable here: native, that family's CLI, or both/);
  assert.match(state, /Save `family_order` with native-reachable families first/);
  assert.match(state, /A harness that lists one family, as a stock Codex does, notes that one native family plus every family its installed CLIs can serve/);
  assert.match(state, /a Codex with several providers configured lists each of those as native/);
  const route = section("routing");
  assert.match(route, /only for a family this harness reaches natively/);
  assert.match(route, /cross-family request such as `-claude` inside Codex is a Claude CLI launch, not a refusal/);
  assert.match(route, /When no route exists for the requested family[\s\S]*never substitute another family/);
});
