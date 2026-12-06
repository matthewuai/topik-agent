import type { AgentDefinition, ValidationOutcome } from "./types";

/** Extracts the JSON object from a pasted reply (tolerates ```json fences and text around it). */
export function extractJson(raw: string): unknown {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced?.[1] ?? trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("no JSON object found");
  return JSON.parse(candidate.slice(start, end + 1));
}

/** Zod parse → semantic validate(). Same path for API and manual output. Pure. */
export function validateAgentOutput<T>(def: AgentDefinition, input: unknown, raw: unknown): ValidationOutcome<T> {
  let value = raw;
  if (typeof raw === "string") {
    try {
      value = extractJson(raw);
    } catch (e) {
      return { ok: false, errors: [`JSON: ${(e as Error).message}`] };
    }
  }
  const parsed = def.output.safeParse(value);
  if (!parsed.success) {
    return { ok: false, errors: parsed.error.issues.map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`) };
  }
  const problems = def.validate ? def.validate(parsed.data, input) : [];
  return problems.length ? { ok: false, errors: problems } : { ok: true, data: parsed.data as T };
}
