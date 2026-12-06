import "server-only";
import type { z } from "zod";
import type { AgentName } from "@/server/agents/models";

export type AgentContext = {
  userId: string;
  level: string;
  now: Date;
};

export interface AgentDefinition<I extends z.ZodType = z.ZodType, O extends z.ZodType = z.ZodType> {
  name: AgentName;
  task: string;
  /** prompts/<agent>/<task>.v<N>.{system,user}.md */
  promptVersion: number;
  input: I;
  output: O;
  maxTokens: number;
  /** Semantic checks Zod can't express. Returns problems (empty = valid). Pure. */
  validate?: (out: z.infer<O>, input: z.infer<I>) => string[];
  /** Values for the user-prompt template, beyond {{input_json}} / {{output_schema}}. */
  templateVars?: (input: z.infer<I>) => Record<string, string>;
}

export type RenderedPrompt = { system: string; user: string; promptVersion: string };

export type ValidationOutcome<T> = { ok: true; data: T } | { ok: false; errors: string[] };
