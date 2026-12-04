-- 0007: notifications, web push subscriptions, progress snapshots
create table public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles on delete cascade,
  kind        text not null check (kind in
    ('daily_reminder','review_due','feedback_ready','weekly_report','streak_risk','ai_task_ready')),
  title       text not null,
  body        text,
  link        text,
  read_at     timestamptz,
  pushed_at   timestamptz,
  dedupe_key  text,
  created_at  timestamptz not null default now(),
  unique (user_id, dedupe_key)
);
create index notifications_user_unread on public.notifications (user_id, created_at desc) where read_at is null;

create table public.push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles on delete cascade,
  endpoint   text unique not null,
  p256dh     text not null,
  auth       text not null,
  user_agent text,
  created_at timestamptz not null default now()
);

create table public.progress_snapshots (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles on delete cascade,
  period        text not null check (period in ('day','week','month')),
  period_start  date not null,
  minutes_by_skill  jsonb not null,
  accuracy_by_skill jsonb not null,
  words_known   int,
  grammar_known int,
  streak_days   int,
  predicted_score jsonb,
  summary_vi    text,
  agent_run_id  uuid references public.agent_runs on delete set null,
  created_at    timestamptz not null default now(),
  unique (user_id, period, period_start)
);
