// Pure metadata ranking: reads JSON from stdin and writes sorted JSON to stdout.
// No inference, network, auth, config writes, agent installs or provider changes.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

export function valueScore(candidate, indexVersion) {
  const value = candidate.value;
  if (!value || value.effort !== "high" || value.index_version !== indexVersion) return null;
  if (!["specialist", "upstream_proxy", "shared_foundation_proxy"].includes(value.kind)) return null;
  if (typeof value.source !== "string" || !/^https:\/\//.test(value.source)) return null;
  if (!Number.isFinite(value.intelligence_index) || value.intelligence_index < 0) return null;
  if (!Number.isFinite(value.cost_per_task_usd) || value.cost_per_task_usd <= 0) return null;
  const ratio = value.intelligence_index / value.cost_per_task_usd;
  if (!Number.isFinite(ratio)) return null;
  return { ratio, intelligence: value.intelligence_index, cost: value.cost_per_task_usd, kind: value.kind };
}

export function rankCyber(profile) {
  if (!profile || !Array.isArray(profile.candidates)) throw new TypeError("Expected a Cyber profile with a candidates array.");
  if (profile.candidates.some(c => !c || typeof c !== "object" || Array.isArray(c))) throw new TypeError("Each candidate must be an object.");
  if (profile.order_source === "user") return { ...profile, candidates: [...profile.candidates] };
  const version = profile.value_index_version ?? "v5.0.1";
  const ranked = profile.candidates.map((candidate, position) => ({ candidate, position, score: valueScore(candidate, version) }));
  ranked.sort((a, b) => {
    if (!a.score || !b.score) return Number(Boolean(b.score)) - Number(Boolean(a.score)) || a.position - b.position;
    return b.score.ratio - a.score.ratio || b.score.intelligence - a.score.intelligence || a.score.cost - b.score.cost || a.position - b.position;
  });
  return {
    ...profile,
    order_source: "vfm",
    value_index_version: version,
    ranking_metric: "aa_index_per_usd_task",
    ranking_status: ranked.length > 0 && ranked.every(c => c.score?.kind === "specialist") ? "measured" : "provisional",
    candidates: ranked.map(({ candidate, score }) => ({ ...candidate, vfm_score: score?.ratio ?? null, vfm_basis: score?.kind ?? "unranked" })),
  };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    process.stdout.write(JSON.stringify(rankCyber(JSON.parse(readFileSync(0, "utf8"))), null, 2) + "\n");
  } catch (error) {
    process.stderr.write((error instanceof Error ? error.message : String(error)) + "\n");
    process.exitCode = 1;
  }
}
