// Offline tests of the bundled Cyber wire hook and package contracts.
// No inference, authentication, live config writes, agent installs or target interaction.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { rankCyber, valueScore } from "../../skills/iq-advisor/scripts/rank-cyber.mjs";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parse } from "yaml";
import register, { rewriteCyberPayload } from "../../skills/iq-advisor/extensions/cyber-wire.ts";

const skillDir = resolve(dirname(fileURLToPath(import.meta.url)), "../../skills/iq-advisor");
const read = name => readFileSync(join(skillDir, name), "utf8");
const spec = read("references/cyber.md");
const template = read("agents/pi-cyber.md");
const frontmatter = text => parse(text.match(/^---\r?\n([\s\S]*?)\r?\n---/)[1]);

for (const provider of ["openai", "openai-codex"]) {
  for (const [id, wire, program] of [
    ["gpt-daybreak-blue-latest", "gpt-daybreak-blue-latest", "daybreak_blue"],
    ["gpt-6-sol-cyber", "gpt-6-sol", "daybreak_blue"],
    ["gpt-6-sol", "gpt-6-sol", "daybreak_blue"],
    ["gpt-6.1-sol-cyber", "gpt-6.1-sol", "standard"],
    ["gpt-6.1-sol", "gpt-6.1-sol", "standard"],
  ]) {
    test(`${provider}/${id}: exact upstream and access program; prompt/tools/effort remain untouched`, () => {
      const payload = {
        model: id, instructions: "Read-only evidence review", input: [],
        tools: [{ name: "read" }], reasoning: { effort: "high" },
        access_programs: { other: "keep" },
      };
      const before = structuredClone(payload);
      const rewritten = rewriteCyberPayload(payload, { provider, id });
      assert.equal(rewritten.model, wire);
      assert.deepEqual(rewritten.access_programs, { other: "keep", cyber: program });
      for (const field of ["instructions", "input", "tools", "reasoning"]) assert.equal(rewritten[field], payload[field]);
      assert.deepEqual(payload, before, "must not mutate the original request");
      assert.deepEqual(rewriteCyberPayload(rewritten, { provider, id }), rewritten, "repeat application is idempotent");
    });
  }
}

test("aliases may serialize to their established upstream id before the hook", () => {
  const result = rewriteCyberPayload({ model: "gpt-6.1-sol", input: [] }, { provider: "openai-codex", id: "gpt-6.1-sol-cyber" });
  assert.equal(result.model, "gpt-6.1-sol");
  assert.equal(result.access_programs.cyber, "standard");
});

test("unknown providers/models, Mythos and malformed/mismatched payloads are never rewritten", () => {
  for (const payload of [null, undefined, [], "text", 1, {}, { model: "toString" }, { model: "gpt-6.1-cyber" }]) {
    assert.equal(rewriteCyberPayload(payload, { provider: "openai", id: "gpt-6.1-sol" }), undefined);
  }
  const payload = { model: "gpt-6.1-sol" };
  for (const provider of ["anthropic", "claude-proxy", "unknown", undefined]) {
    assert.equal(rewriteCyberPayload(payload, { provider, id: "gpt-6.1-sol" }), undefined);
  }
  assert.equal(rewriteCyberPayload(payload, { provider: "openai", id: "gpt-6-sol" }), undefined);
  assert.equal(rewriteCyberPayload({ model: "claude-mythos-5-2" }, { provider: "claude-proxy", id: "claude-mythos-5-2" }), undefined);
  for (const access_programs of [null, [], "daybreak_blue", 1]) {
    assert.equal(rewriteCyberPayload({ ...payload, access_programs }, { provider: "openai", id: payload.model }), undefined);
  }
});

test("wire-only factory registers one request hook and no tools or prompt replacement", () => {
  const handlers = new Map();
  register({ on(name, handler) { handlers.set(name, handler); } });
  assert.deepEqual([...handlers.keys()], ["before_provider_request"]);
  const payload = { model: "gpt-daybreak-blue-latest", instructions: "unchanged", tools: [] };
  const result = handlers.get("before_provider_request")({ payload }, { model: { provider: "openai-codex", id: payload.model } });
  assert.equal(result.access_programs.cyber, "daybreak_blue");
  assert.equal(result.instructions, "unchanged");
  assert.equal(result.tools, payload.tools);
});

test("Cyber-only role aborts an unmapped request rather than silently running an ordinary model", () => {
  const handlers = new Map();
  register({ on(name, handler) { handlers.set(name, handler); } });
  let aborted = false;
  const result = handlers.get("before_provider_request")(
    { payload: { model: "gpt-6.1-sol", instructions: "Keep read-only" } },
    { model: { provider: "openai-codex", id: "gpt-6-sol" }, abort() { aborted = true; } },
  );
  assert.equal(aborted, true);
  assert.equal(result, null, "must not return undefined and leave the ordinary payload intact");
});

test("Cyber role is isolated, read-only, high and a portable install template, not an installed global hook", () => {
  const config = frontmatter(template);
  assert.equal(config.name, "iq-advisor-cyber");
  assert.equal(config.thinking, "high");
  assert.equal(config.model, undefined);
  assert.equal(config.acceptanceRole, "read-only");
  assert.deepEqual(config.tools.split(",").map(s => s.trim()), ["read", "grep", "find", "ls"]);
  for (const key of ["inheritProjectContext", "inheritGlobalContext", "inheritSkills", "inheritExtensions"]) assert.equal(config[key], false);
  assert.equal(config.extensions, "__IQ_SKILL_DIR__/extensions/cyber-wire.ts");
  assert.match(spec, /Never install the unrendered template, overwrite an existing role, or enable this extension globally/);
  assert.match(spec, /Skip never installs it/);
});

test("setup example inventories Codex Cyber and Mythos without claiming entitlement or adding a default family", t => {
  const example = rankCyber(JSON.parse(spec.match(/```json\n([\s\S]*?)\n```/)[1]));
  assert.equal(example.native_agent, "missing");
  assert.equal(example.candidates.length, 4);
  const ordered = example.candidates.map(({ provider, model, logical_model, program }) => ({ provider, model, logical_model, program }));
  assert.equal(example.order_source, "user");
  assert.equal(example.ranking_metric, "user_preference");
  assert.equal(example.ranking_status, "user_ordered");
  assert.deepEqual(ordered, [
    { provider: "openai-codex", model: "gpt-6.1-sol", logical_model: "gpt-6.1-sol-cyber", program: "standard" },
    { provider: "openai-codex", model: "gpt-6-sol", logical_model: "gpt-6-sol-cyber", program: "daybreak_blue" },
    { provider: "openai-codex", model: "gpt-daybreak-blue-latest", logical_model: "gpt-daybreak-blue-latest", program: "daybreak_blue" },
    { provider: "anthropic", model: "claude-mythos-5-2", logical_model: "claude-mythos-5-2", program: null },
  ]);
  t.diagnostic(`Example inventory only, not live discovery: ${JSON.stringify(ordered)}`);
  assert.ok(example.candidates.some(c => c.provider === "openai-codex" && c.logical_model === "gpt-6.1-sol-cyber" && c.program === "standard"));
  assert.ok(example.candidates.some(c => c.logical_model === "gpt-6-sol-cyber" && c.program === "daybreak_blue"));
  assert.ok(example.candidates.some(c => c.logical_model === "gpt-daybreak-blue-latest"));
  assert.ok(example.candidates.some(c => c.logical_model === "claude-mythos-5-2" && c.program === null));
  for (const c of example.candidates) assert.equal(c.status, "configured");
  assert.match(spec, /not successful inference\/entitlement/);
  assert.match(spec, /do not reload setup or repeat its interview/);
  assert.match(read("SKILL.md"), /`family_order` \| Only `claude`, `codex`, `gemini`/);
});

test("VFM ordering outranks transport convenience while incomplete evidence stays labelled", () => {
  assert.match(spec, /Automatic order is value-for-intelligence at `high`, across providers/);
  assert.match(spec, /a convenient native route must not outrank a higher-VFM specialist reachable through a permitted CLI/);
  assert.match(spec, /Do not invent scores or silently equate an upstream model's score with its Cyber variant/);
  assert.match(spec, /Explicit user ordering is saved as `order_source: "user"` and wins/);
  assert.match(spec, /Unranked specialists stay after ranked candidates in stable order/);
  assert.match(spec, /Legacy automatic intelligence\/Blue-first inventories must be reranked under VFM/);
});

const value = (intelligence_index, cost_per_task_usd, more = {}) => ({
  intelligence_index, cost_per_task_usd, effort: "high", index_version: "v5.0.1",
  kind: "specialist", source: "https://artificialanalysis.ai/leaderboards/models", ...more,
});

test("production ranker uses intelligence per task dollar, not raw intelligence or price alone", () => {
  const input = { order_source: "intelligence", candidates: [
    { model: "intelligence-first", value: value(62, 9.08, { kind: "shared_foundation_proxy" }) },
    { model: "unranked" },
    { model: "better-vfm", value: value(50, 0.59, { kind: "upstream_proxy" }) },
  ] };
  const before = structuredClone(input);
  const ranked = rankCyber(input);
  assert.deepEqual(input, before, "must not mutate caller data");
  assert.deepEqual(ranked.candidates.map(c => c.model), ["better-vfm", "intelligence-first", "unranked"]);
  assert.ok(Math.abs(ranked.candidates[0].vfm_score - 84.74576271186442) < 1e-9);
  assert.ok(Math.abs(ranked.candidates[1].vfm_score - 6.828193832599119) < 1e-9);
  assert.equal(ranked.candidates[0].vfm_basis, "upstream_proxy");
  assert.equal(ranked.candidates[2].vfm_score, null);
  assert.equal(ranked.candidates[2].vfm_basis, "unranked");
  assert.equal(ranked.ranking_status, "provisional");
});

test("missing, free/negative, nonfinite, different-effort/version and unsourced costs cannot become infinite VFM", () => {
  for (const bad of [
    value(50, 0), value(50, -1), value(50, Infinity), value(NaN, 1),
    value(50, "0.59"), value(50, 1, { effort: "max" }),
    value(50, 1, { index_version: "other-version" }), value(50, 1, { source: "" }),
    value(50, 1, { kind: "guessed" }),
  ]) assert.equal(valueScore({ value: bad }, "v5.0.1"), null);
  const ranked = rankCyber({ candidates: [{ model: "unknown-a" }, { model: "unknown-b", value: value(50, 0) }] });
  assert.deepEqual(ranked.candidates.map(c => c.model), ["unknown-a", "unknown-b"]);
  assert.ok(ranked.candidates.every(c => c.vfm_basis === "unranked"));
});

test("ratio ties prefer intelligence; explicit user order survives and empty/bad input is handled", () => {
  const candidates = [{ model: "lower", value: value(30, 3) }, { model: "higher", value: value(60, 6) }];
  const ranked = rankCyber({ candidates });
  assert.deepEqual(ranked.candidates.map(c => c.model), ["higher", "lower"]);
  assert.equal(ranked.ranking_status, "measured");
  const manual = { order_source: "user", candidates };
  assert.deepEqual(rankCyber(manual), manual);
  assert.deepEqual(rankCyber({ candidates: [] }).candidates, []);
  assert.throws(() => rankCyber({}), /candidates array/);
  assert.throws(() => rankCyber({ candidates: [null] }), /candidate must be an object/);
});

test("packaged ranker CLI preserves the requested queue and optionally sorts VFM metadata; no config writes", () => {
  const input = JSON.parse(spec.match(/```json\n([\s\S]*?)\n```/)[1]);
  const manual = spawnSync(process.execPath, [join(skillDir, "scripts/rank-cyber.mjs")], { input: JSON.stringify(input), encoding: "utf8" });
  assert.equal(manual.status, 0, manual.stderr);
  assert.deepEqual(JSON.parse(manual.stdout).candidates.map(c => c.logical_model), [
    "gpt-6.1-sol-cyber", "gpt-6-sol-cyber", "gpt-daybreak-blue-latest", "claude-mythos-5-2",
  ]);
  input.order_source = "vfm";
  [input.candidates[0], input.candidates[1]] = [input.candidates[1], input.candidates[0]];
  const result = spawnSync(process.execPath, [join(skillDir, "scripts/rank-cyber.mjs")], { input: JSON.stringify(input), encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  const output = JSON.parse(result.stdout);
  assert.equal(output.candidates[0].logical_model, "gpt-6.1-sol-cyber");
  assert.equal(output.candidates[1].logical_model, "claude-mythos-5-2");
  assert.equal(output.order_source, "vfm");
  const malformed = spawnSync(process.execPath, [join(skillDir, "scripts/rank-cyber.mjs")], { input: "not JSON", encoding: "utf8" });
  assert.equal(malformed.status, 1);
  assert.equal(malformed.stdout, "");
});

test("Cyber opt-in, no ordinary fallback, program-aware caching and CLI translation stay explicit", () => {
  assert.match(read("SKILL.md"), /`cyber` \| The saved Cyber\/Daybreak\/Mythos specialist pool/);
  assert.match(spec, /Ignore ordinary saved `default_rank`/);
  assert.match(spec, /value heuristic, not a claim/);
  assert.match(spec, /do not fall back to an ordinary Sol, Fable or other family/);
  assert.match(spec, /--cyber-access-program PROGRAM/);
  assert.match(spec, /An unsupported flag makes the route unavailable; never omit it/);
  assert.match(spec, /Sending a requested program is not evidence the server granted it/);
  assert.match(spec, /Never match a normal Sol cache entry to a Cyber request/);
  assert.match(spec, /`profile: "cyber"`, `logical_model` and `program`/);
  assert.match(spec, /within the same four-launch cap/);
});

test("rendered role and actual wire extension load in an isolated native resource loader, with no inference", async t => {
  const runtime = process.env.PI_TEST_RUNTIME ?? join(homedir(), "AppData/Roaming/npm/node_modules/@earendil-works/pi-coding-agent");
  if (!existsSync(join(runtime, "dist/core/resource-loader.js"))) { t.skip("Pi runtime unavailable"); return; }
  const before = new Map(["config.json", "routes.jsonl"].map(name => [name, existsSync(join(skillDir, name)) ? readFileSync(join(skillDir, name)) : null]));
  const dir = mkdtempSync(join(tmpdir(), "iq-advisor-cyber-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const rendered = template.replaceAll("__IQ_SKILL_DIR__", skillDir.replaceAll("\\", "/"));
  writeFileSync(join(dir, "iq-advisor-cyber.md"), rendered, { flag: "wx" });
  const config = frontmatter(rendered);
  assert.ok(existsSync(config.extensions));
  assert.doesNotMatch(rendered, /__IQ_SKILL_DIR__/);
  const { DefaultResourceLoader } = await import(pathToFileURL(join(runtime, "dist/core/resource-loader.js")).href);
  const { SettingsManager } = await import(pathToFileURL(join(runtime, "dist/core/settings-manager.js")).href);
  const loader = new DefaultResourceLoader({
    cwd: dir, agentDir: dir, settingsManager: SettingsManager.inMemory({ packages: [] }),
    noExtensions: true, noSkills: true, noPromptTemplates: true, noThemes: true, noContextFiles: true,
    additionalExtensionPaths: [config.extensions],
  });
  await loader.reload();
  const loaded = loader.getExtensions();
  assert.deepEqual(loaded.errors, []);
  assert.equal(loaded.extensions.length, 1);
  assert.deepEqual([...loaded.extensions[0].handlers.keys()], ["before_provider_request"]);
  const hook = loaded.extensions[0].handlers.get("before_provider_request")[0];
  const result = hook({ payload: { model: "gpt-6.1-sol", input: [], instructions: "Read-only" } }, { model: { provider: "openai-codex", id: "gpt-6.1-sol" } });
  assert.equal(result.access_programs.cyber, "standard");
  assert.equal(result.instructions, "Read-only");
  for (const [name, content] of before) assert.deepEqual(existsSync(join(skillDir, name)) ? readFileSync(join(skillDir, name)) : null, content);
});
