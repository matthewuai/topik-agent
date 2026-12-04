-- 0005: per-user plans, weeks, daily tasks, study sessions, exercise attempts
create table public.study_plans (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles on delete cascade,
  goal_id     uuid not null references public.learning_goals on delete cascade,
  start_date  date not null,
  weeks       int  not null default 36 check (weeks between 1 and 60),
  daily_split jsonb not null,
  version     int  not null default 1,
  is_active   boolean not null default true,
  agent_run_id uuid references public.agent_runs on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index one_active_plan on public.study_plans(user_id) where is_active;
create trigger study_plans_updated_at before update on public.study_plans
  for each row execute function public.set_updated_at();

create table public.study_weeks (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles on delete cascade,
  plan_id      uuid not null references public.study_plans on delete cascade,
  week_number  int  not null check (week_number between 1 and 60),
  phase        text not null,
  start_date   date not null,
  theme        text,
  targets      jsonb not null,
  focus_notes  text,
  unique (plan_id, week_number)
);
create index study_weeks_user on public.study_weeks (user_id, start_date);

create table public.daily_tasks (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles on delete cascade,
  week_id      uuid not null references public.study_weeks on delete cascade,
  task_date    date not null,
  skill        public.skill not null,
  title        text not null,
  planned_minutes int not null check (planned_minutes between 1 and 300),
  payload      jsonb not null default '{}',
  status       public.task_status not null default 'pending',
  completed_at timestamptz,
  sort_order   int not null default 0,
  unique (user_id, task_date, skill, sort_order)
);
create index daily_tasks_user_date on public.daily_tasks (user_id, task_date);

create table public.study_sessions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles on delete cascade,
  daily_task_id uuid references public.daily_tasks on delete set null,
  skill        public.skill not null,
  started_at   timestamptz not null default now(),
  ended_at     timestamptz,
  active_seconds int not null default 0 check (active_seconds >= 0),
  summary      jsonb,
  check (ended_at is null or ended_at >= started_at)
);
create index study_sessions_user_started on public.study_sessions (user_id, started_at desc);

-- written by the server after deterministic grading (users read only)
create table public.exercise_attempts (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles on delete cascade,
  exercise_id  uuid not null references public.exercises on delete cascade,
  session_id   uuid references public.study_sessions on delete set null,
  response     jsonb not null,
  is_correct   boolean,
  score        numeric(5,2),
  time_spent_sec int,
  created_at   timestamptz not null default now()
);
create index exercise_attempts_user on public.exercise_attempts (user_id, created_at desc);

-- ===== SRS (FSRS state per user per item) =====
create table public.vocabulary_cards (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles on delete cascade,
  vocabulary_id uuid references public.vocabulary on delete cascade,
  grammar_id   uuid references public.grammar_points on delete cascade,
  due_at       timestamptz not null default now(),
  stability    double precision not null default 0,
  difficulty   double precision not null default 0,
  reps         int not null default 0,
  lapses       int not null default 0,
  state        smallint not null default 0 check (state between 0 and 3), -- new, learning, review, relearning
  last_review_at timestamptz,
  suspended    boolean not null default false,
  check (num_nonnulls(vocabulary_id, grammar_id) = 1),
  unique (user_id, vocabulary_id),
  unique (user_id, grammar_id)
);
create index vocabulary_cards_due on public.vocabulary_cards (user_id, due_at) where not suspended;

create table public.vocabulary_reviews (   -- immutable log
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles on delete cascade,
  card_id     uuid not null references public.vocabulary_cards on delete cascade,
  rating      smallint not null check (rating between 1 and 4),  -- again, hard, good, easy
  reviewed_at timestamptz not null default now(),
  elapsed_days double precision,
  scheduled_days double precision,
  review_mode text not null default 'recognition' check (review_mode in ('recognition','recall','typing'))
);
create index vocabulary_reviews_user on public.vocabulary_reviews (user_id, reviewed_at desc);
