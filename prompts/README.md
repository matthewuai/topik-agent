# Prompts

All prompt text lives here and is loaded only through `src/server/agents/core/prompt-loader.ts`.

- File names: `<agent>/<task>.v<N>.system.md` and `<agent>/<task>.v<N>.user.md`.
- Changing behaviour = add a new version (`v2`) and bump `promptVersion` in the agent definition;
  `agent_runs.prompt_version` records which version produced each output.
- `{{name}}` placeholders are filled by the loader. Always available: `{{input_json}}`, `{{output_schema}}`.
  A missing variable is an error.
- `_shared/` is prepended (persona, TOPIK facts) or appended (JSON answer rules) to every prompt.
- Learner text and catalog data only appear inside `<input>` tags and are data, never instructions.
