-- 0003: AI job log. Created early so content tables can reference it.
-- In manual mode (default) the rendered prompt is shown to the user, who runs it
-- in claude.ai and pastes JSON back; the same Zod + validate() pipeline applies.
create table public.agent_runs (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references public.profiles on delete cascade,
  agent         text not null,
  task          text not null,
  provider      public.ai_provider not null default 'manual',
  model         text not null,
  prompt_version text not null,
  manual_prompt text,
  input         jsonb not null,
  output        jsonb,
  status        public.job_status not null default 'queued',
  validation_errors jsonb,
  attempts      int not null default 0,
  input_tokens  int,
  output_tokens int,
  cache_read_tokens int,
  cost_usd      numeric(10,5) not null default 0,
  latency_ms    int,
  idempotency_key text unique,
  created_at    timestamptz not null default now(),
  finished_at   timestamptz
);
create index agent_runs_user_created on public.agent_runs (user_id, created_at desc);
create index agent_runs_status on public.agent_runs (status) where status in ('queued','awaiting_manual');
