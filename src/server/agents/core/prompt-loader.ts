import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import type { AgentDefinition, RenderedPrompt } from "./types";

const PROMPTS_DIR = path.join(process.cwd(), "prompts");
const cache = new Map<string, string>();

function read(rel: string): string {
  const hit = cache.get(rel);
  if (hit !== undefined) return hit;
  const full = path.join(PROMPTS_DIR, rel);
  if (!full.startsWith(PROMPTS_DIR + path.sep)) throw new Error(`prompt path escapes prompts/: ${rel}`);
  const text = readFileSync(full, "utf8");
  cache.set(rel, text);
  return text;
}

/** Replaces {{name}} placeholders; unknown placeholders are an error (catches template typos). */
export function fillTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{\s*([a-z_]+)\s*\}\}/g, (_, name: string) => {
    const v = vars[name];
    if (v === undefined) throw new Error(`missing template variable: ${name}`);
    return v;
  });
}

export function outputJsonSchema(def: AgentDefinition): string {
  const schema = z.toJSONSchema(def.output, { target: "draft-2020-12" }) as Record<string, unknown>;
  delete schema.$schema;
  return JSON.stringify(schema, null, 2);
}

/**
 * Renders the system + user prompt. Learner/catalog data goes inside <input> XML tags as JSON;
 * the shared persona states that tagged content is data, never instructions.
 */
export function renderPrompt(def: AgentDefinition, input: unknown): RenderedPrompt {
  const base = `${def.name}/${def.task}.v${def.promptVersion}`;
  const system = [read("_shared/persona.md"), read("_shared/topik-facts.md"), read(`${base}.system.md`)].join("\n\n");
  const vars = {
    input_json: JSON.stringify(input, null, 2),
    output_schema: outputJsonSchema(def),
    ...(def.templateVars ? def.templateVars(input as never) : {}),
  };
  const user = fillTemplate(read(`${base}.user.md`), vars) + "\n\n" + fillTemplate(read("_shared/json-answer.md"), vars);
  return { system, user, promptVersion: base };
}

/** One prompt to paste into claude.ai (manual provider). */
export function manualPromptText(p: RenderedPrompt): string {
  return `${p.system}\n\n---\n\n${p.user}`;
}

export function repairPromptText(errors: string[], def: AgentDefinition): string {
  return fillTemplate(read("_shared/repair.md"), {
    errors: errors.map((e) => `- ${e}`).join("\n"),
    output_schema: outputJsonSchema(def),
  });
}
