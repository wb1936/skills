import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

type Program = "standard" | "daybreak_blue";
type Mapping = { model: string; program: Program };

// Explicit existing provider mappings only; this module grants no access.
const mappings: Record<string, Mapping> = {
  "gpt-daybreak-blue-latest": { model: "gpt-daybreak-blue-latest", program: "daybreak_blue" },
  "gpt-6-sol-cyber": { model: "gpt-6-sol", program: "daybreak_blue" },
  "gpt-6-sol": { model: "gpt-6-sol", program: "daybreak_blue" },
  "gpt-6.1-sol-cyber": { model: "gpt-6.1-sol", program: "standard" },
  "gpt-6.1-sol": { model: "gpt-6.1-sol", program: "standard" },
};

export function rewriteCyberPayload(
  payload: unknown,
  selected?: { provider?: unknown; id?: string },
): Record<string, unknown> | undefined {
  if (selected?.provider !== "openai" && selected?.provider !== "openai-codex") return;
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return;
  const body = payload as Record<string, unknown>;
  if (typeof body.model !== "string") return;
  const requested = Object.hasOwn(mappings, body.model) ? mappings[body.model] : undefined;
  const active = selected.id && Object.hasOwn(mappings, selected.id) ? mappings[selected.id] : undefined;
  if (!requested || !active || requested.model !== active.model || requested.program !== active.program) return;
  const programs = body.access_programs;
  if (programs !== undefined && (!programs || typeof programs !== "object" || Array.isArray(programs))) return;
  return {
    ...body,
    model: requested.model,
    access_programs: { ...(programs as Record<string, unknown> | undefined), cyber: requested.program },
  };
}

// Child-only, wire-only: no prompt replacement, tools, model registration or I/O.
export default function register(pi: ExtensionAPI) {
  pi.on("before_provider_request", ({ payload }, ctx) => {
    const rewritten = rewriteCyberPayload(payload, ctx.model);
    if (rewritten) return rewritten;
    // This role is Cyber-only. Do not leave an unmapped ordinary request intact.
    // Provider-hook exceptions are logged/swallowed by the host, so abort instead.
    ctx.abort();
    return null;
  });
}
