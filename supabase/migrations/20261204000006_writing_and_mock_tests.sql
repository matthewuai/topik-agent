-- 0006: writing submissions + AI feedback, mock tests and attempts
create table public.writing_submissions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles on delete cascade,
  exercise_id  uuid references public.exercises on delete set null,
  question_type public.exercise_type not null check (question_type in
    ('writing_51_52','writing_53','writing_54','writing_ibt_short','writing_ibt_essay')),
  prompt_snapshot jsonb not null,
  text_ko      text not null,
  char_count   int not null check (char_count >= 0),
  time_spent_sec int,
  status       public.job_status not null default 'queued',
  test_attempt_id uuid,
  agent_run_id uuid references public.agent_runs on delete set null,
  created_at   timestamptz not null default now()
);
create index writing_submissions_user on public.writing_submissions (user_id, created_at desc);

create table public.writing_feedback (
  id            uuid primary key default gen_random_uuid(),
  submission_id uuid unique not null references public.writing_submissions on delete cascade,
  user_id       uuid not null references public.profiles on delete cascade,
  score         numeric(5,2) not null check (score >= 0),
  max_score     numeric(5,2) not null check (max_score > 0),
  rubric        jsonb not null,
  corrections   jsonb not null,
  model_answer  text,
  confidence    numeric(3,2) check (confidence between 0 and 1),
  agent_run_id  uuid not null references public.agent_runs on delete restrict,
  created_at    timestamptz not null default now(),
  check (score <= max_score)
);

create table public.mock_tests (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  kind        text not null check (kind in ('full_topik2','section','mini')),
  format      public.exam_format not null default 'ibt',
  sections    jsonb not null,
  origin      public.content_origin not null,
  source_reference text,
  status      public.content_status not null default 'draft',
  created_at  timestamptz not null default now()
);

create table public.mock_test_items (
  id          uuid primary key default gen_random_uuid(),
  mock_test_id uuid not null references public.mock_tests on delete cascade,
  exercise_id uuid not null references public.exercises on delete restrict,
  section     public.skill not null,
  position    int not null,
  points      numeric(5,2) not null,
  unique (mock_test_id, section, position)
);

-- attempts/answers are written by the server (server-computed deadlines and scoring)
create table public.test_attempts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles on delete cascade,
  mock_test_id uuid not null references public.mock_tests on delete restrict,
  status      public.attempt_status not null default 'in_progress',
  started_at  timestamptz not null default now(),
  deadline_at timestamptz not null,
  submitted_at timestamptz,
  score_listening numeric(5,2),
  score_reading   numeric(5,2),
  score_writing   numeric(5,2),
  score_total     numeric(5,2),
  estimated_level public.topik_level,
  analysis    jsonb,
  agent_run_id uuid references public.agent_runs on delete set null,
  check (deadline_at > started_at)
);
create index test_attempts_user on public.test_attempts (user_id, started_at desc);

alter table public.writing_submissions
  add constraint writing_submissions_test_attempt_fk
  foreign key (test_attempt_id) references public.test_attempts on delete set null;

create table public.test_answers (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles on delete cascade,
  attempt_id   uuid not null references public.test_attempts on delete cascade,
  item_id      uuid not null references public.mock_test_items on delete restrict,
  response     jsonb,
  is_correct   boolean,
  score        numeric(5,2),
  answered_at  timestamptz not null default now(),
  unique (attempt_id, item_id)
);
