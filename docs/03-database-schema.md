# 03 — Database Schema (Supabase PostgreSQL)

Status: **Draft for approval** · Phase 1. The SQL below is the design; in Phase 2 it becomes `supabase/migrations/*.sql`.

## 1. Conventions
- `uuid` PKs (`gen_random_uuid()`), `created_at`/`updated_at timestamptz` (trigger `set_updated_at`).
- Two kinds of tables:
  - **Catalog** (shared content: lessons, vocabulary, grammar, exercises, audio, mock tests). RLS: `select` for authenticated users where `status = 'published'`; write only for `admin`.
  - **User-owned** (everything with `user_id`). RLS: `user_id = auth.uid()` for all operations.
- AI-generated content carries `origin` (`curated` | `official` | `ai_generated`) and, if AI, `agent_run_id`.
- Enums as Postgres enums; JSON payloads as `jsonb` validated by Zod at the app boundary.
- Dates that mean "a study day" are `date` in the user's TZ (`profiles.timezone`).

## 2. Entity overview

```
profiles 1─* learning_goals 1─* study_plans 1─* study_weeks 1─* daily_tasks *─1 lessons
                                                     │                 └─* study_sessions
lessons *─* vocabulary (lesson_vocabulary)   lessons *─* grammar_points (lesson_grammar)
exercises *─1 lessons | audio_assets | reading passage
profiles 1─* vocabulary_cards (FSRS state) 1─* vocabulary_reviews (log)
profiles 1─* writing_submissions 1─1 writing_feedback
mock_tests 1─* mock_test_items *─1 exercises
profiles 1─* test_attempts 1─* test_answers *─1 mock_test_items
profiles 1─* agent_runs, notifications, push_subscriptions, progress_snapshots
```

## 3. DDL (design)

```sql
-- ===== Enums =====
create type user_role         as enum ('learner','admin');
create type skill             as enum ('vocabulary','grammar','listening','reading','writing','review');
create type content_status    as enum ('draft','in_review','published','archived');
create type content_origin    as enum ('curated','official','ai_generated');
create type rights_status     as enum ('unknown','personal_use','licensed','public_domain','prohibited');
create type task_status       as enum ('pending','in_progress','done','skipped');
create type exercise_type     as enum ('mcq','fill_blank','ordering','short_answer','word_insertion','sentence_insertion','drag_drop',
                                     'writing_51_52','writing_53','writing_54','writing_ibt_short','writing_ibt_essay','typing_drill');
create type exam_format       as enum ('ibt','pbt');
create type ai_provider       as enum ('api','manual');
create type job_status        as enum ('queued','running','awaiting_manual','succeeded','failed','invalid_output');
create type attempt_status    as enum ('in_progress','submitted','graded','abandoned');
create type topik_level       as enum ('topik1_1','topik1_2','topik2_3','topik2_4','topik2_5','topik2_6');

-- ===== Users =====
-- (writing_ibt_* and typing_drill types support TOPIK IBT; IBT reading adds word/sentence insertion and drag & drop)
create table profiles (
  id              uuid primary key references auth.users on delete cascade,
  display_name    text,
  role            user_role not null default 'learner',
  timezone        text not null default 'Asia/Ho_Chi_Minh',
  ui_locale       text not null default 'vi',
  daily_minutes   int  not null default 120 check (daily_minutes between 15 and 300),
  reminder_time   time not null default '19:00',
  current_level   topik_level not null default 'topik1_1',
  exam_format     exam_format not null default 'ibt',
  ai_monthly_cap_usd numeric(6,2) not null default 0,   -- 0 = manual-only (current choice)
  ai_provider_overrides jsonb not null default '{}',  -- {"planner":"manual","writing":"api"}
  onboarded_at    timestamptz,
  created_at timestamptz default now(), updated_at timestamptz default now()
);

create table learning_goals (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references profiles on delete cascade,
  target_level  topik_level not null default 'topik2_4',
  exam_format   exam_format not null default 'ibt',
  target_score  int check (target_score between 0 and 600),  -- IBT: 300–340 / 600; PBT: 155–175 / 300
  target_score_breakdown jsonb,          -- IBT example {listening:115, reading:115, writing:90}
  exam_date     date,                    -- target TOPIK sitting
  gks_intake    text,                    -- e.g. '2028-embassy'
  is_active     boolean not null default true,
  created_at timestamptz default now(), updated_at timestamptz default now()
);
create unique index one_active_goal on learning_goals(user_id) where is_active;

-- ===== Plans =====
create table study_plans (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references profiles on delete cascade,
  goal_id     uuid not null references learning_goals on delete cascade,
  start_date  date not null,
  weeks       int  not null default 36,
  daily_split jsonb not null,           -- {vocabulary:20, grammar:25, listening:25, reading:25, writing:20, review:5}
  version     int  not null default 1,
  is_active   boolean not null default true,
  agent_run_id uuid,                    -- planner run that produced it
  created_at timestamptz default now(), updated_at timestamptz default now()
);

create table study_weeks (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references profiles on delete cascade,
  plan_id      uuid not null references study_plans on delete cascade,
  week_number  int  not null check (week_number between 1 and 60),
  phase        text not null,           -- 'foundation' | 'topik2_bridge' | 'exam_prep' ...
  start_date   date not null,
  theme        text,
  targets      jsonb not null,          -- {new_words:120, grammar_points:6, reading_items:20, listening_items:15, writing_tasks:3}
  focus_notes  text,
  unique (plan_id, week_number)
);

-- ===== Catalog content =====
create table lessons (
  id          uuid primary key default gen_random_uuid(),
  slug        text unique not null,
  level       topik_level not null,
  skill       skill not null,
  title_ko    text not null,
  title_vi    text not null,
  body        jsonb not null,           -- structured lesson blocks
  sequence    int,
  origin      content_origin not null default 'curated',
  status      content_status not null default 'draft',
  agent_run_id uuid,
  created_at timestamptz default now(), updated_at timestamptz default now()
);

create table vocabulary (
  id           uuid primary key default gen_random_uuid(),
  word         text not null,
  hanja        text,
  pos          text,                    -- noun, verb, adj...
  meaning_vi   text not null,
  meaning_en   text,
  level        topik_level not null,
  frequency_rank int,
  examples     jsonb not null default '[]',  -- [{ko, vi}]
  tags         text[] default '{}',
  origin       content_origin not null default 'curated',
  status       content_status not null default 'draft',
  unique (word, pos, meaning_vi)
);

create table grammar_points (
  id           uuid primary key default gen_random_uuid(),
  pattern      text not null,           -- '-(으)ㄹ 수 있다'
  level        topik_level not null,
  meaning_vi   text not null,
  form_rules   jsonb not null,          -- conjugation rules
  examples     jsonb not null default '[]',
  common_errors jsonb default '[]',
  similar_patterns uuid[] default '{}',
  origin       content_origin not null default 'curated',
  status       content_status not null default 'draft',
  unique (pattern, meaning_vi)
);

create table lesson_vocabulary (lesson_id uuid references lessons on delete cascade, vocabulary_id uuid references vocabulary on delete cascade, primary key (lesson_id, vocabulary_id));
create table lesson_grammar    (lesson_id uuid references lessons on delete cascade, grammar_id uuid references grammar_points on delete cascade, primary key (lesson_id, grammar_id));

create table audio_assets (
  id              uuid primary key default gen_random_uuid(),
  title           text not null,
  source_name     text not null,        -- e.g. 'NIIED TOPIK 91회 듣기'
  source_url      text,
  source_reference text,                -- exam number / book + track
  level           topik_level not null,
  storage_path    text not null,        -- private bucket 'audio'
  duration_sec    int,
  checksum_sha256 text not null,        -- proves file unmodified since ingest
  transcript      text,
  transcript_source content_origin,     -- official or curated; never AI-invented
  rights_status   rights_status not null default 'unknown',
  rights_notes    text,
  verified_by     uuid references profiles,
  verified_at     timestamptz,
  status          content_status not null default 'draft',
  created_at timestamptz default now(), updated_at timestamptz default now(),
  constraint publish_requires_rights check (
    status <> 'published' or (rights_status in ('personal_use','licensed','public_domain') and verified_at is not null))
);

create table reading_passages (
  id          uuid primary key default gen_random_uuid(),
  level       topik_level not null,
  text_ko     text not null,
  source_name text,
  origin      content_origin not null,
  rights_status rights_status not null default 'unknown',
  status      content_status not null default 'draft',
  agent_run_id uuid
);

create table exercises (
  id            uuid primary key default gen_random_uuid(),
  type          exercise_type not null,
  skill         skill not null,
  level         topik_level not null,
  topik_question_no int,                -- 1..50 / 51..54 when it mirrors exam format
  lesson_id     uuid references lessons on delete set null,
  audio_id      uuid references audio_assets on delete restrict,
  passage_id    uuid references reading_passages on delete restrict,
  prompt        jsonb not null,         -- question stem, options, images
  answer_key    jsonb,                  -- correct option(s) / model answer
  answer_key_verified_by uuid references profiles,
  answer_key_verified_at timestamptz,
  explanation   jsonb,
  points        numeric(5,2) not null default 2,
  origin        content_origin not null,
  owner_id      uuid references profiles on delete cascade,  -- null = shared catalog; set = personal AI exercise
  status        content_status not null default 'draft',
  agent_run_id  uuid,
  created_at timestamptz default now(),
  constraint listening_needs_audio check (skill <> 'listening' or audio_id is not null),
  constraint official_needs_verified_key check (origin <> 'official' or status <> 'published' or answer_key_verified_at is not null)
);

-- ===== Daily work =====
create table daily_tasks (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references profiles on delete cascade,
  week_id      uuid not null references study_weeks on delete cascade,
  task_date    date not null,
  skill        skill not null,
  title        text not null,
  planned_minutes int not null,
  payload      jsonb not null default '{}',  -- {lesson_id, exercise_ids[], card_count}
  status       task_status not null default 'pending',
  completed_at timestamptz,
  sort_order   int not null default 0,
  unique (user_id, task_date, skill, sort_order)
);
create index on daily_tasks (user_id, task_date);

create table study_sessions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references profiles on delete cascade,
  daily_task_id uuid references daily_tasks on delete set null,
  skill        skill not null,
  started_at   timestamptz not null default now(),
  ended_at     timestamptz,
  active_seconds int default 0,
  summary      jsonb                    -- {correct:8,total:10}
);

create table exercise_attempts (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references profiles on delete cascade,
  exercise_id  uuid not null references exercises on delete cascade,
  session_id   uuid references study_sessions on delete set null,
  response     jsonb not null,
  is_correct   boolean,
  score        numeric(5,2),
  time_spent_sec int,
  created_at   timestamptz default now()
);

-- ===== SRS =====
create table vocabulary_cards (               -- FSRS state per user per item
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references profiles on delete cascade,
  vocabulary_id uuid references vocabulary on delete cascade,
  grammar_id   uuid references grammar_points on delete cascade,
  due_at       timestamptz not null default now(),
  stability    double precision not null default 0,
  difficulty   double precision not null default 0,
  reps         int not null default 0,
  lapses       int not null default 0,
  state        smallint not null default 0, -- 0 new,1 learning,2 review,3 relearning
  last_review_at timestamptz,
  suspended    boolean not null default false,
  check (num_nonnulls(vocabulary_id, grammar_id) = 1),
  unique (user_id, vocabulary_id), unique (user_id, grammar_id)
);
create index on vocabulary_cards (user_id, due_at) where not suspended;

create table vocabulary_reviews (             -- immutable review log
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references profiles on delete cascade,
  card_id     uuid not null references vocabulary_cards on delete cascade,
  rating      smallint not null check (rating between 1 and 4), -- again/hard/good/easy
  reviewed_at timestamptz not null default now(),
  elapsed_days double precision, scheduled_days double precision,
  review_mode text not null default 'recognition' -- recognition | recall | typing
);

-- ===== Writing =====
create table writing_submissions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references profiles on delete cascade,
  exercise_id  uuid references exercises on delete set null,
  question_type exercise_type not null check (question_type in ('writing_51_52','writing_53','writing_54','writing_ibt_short','writing_ibt_essay')),
  prompt_snapshot jsonb not null,
  text_ko      text not null,
  char_count   int not null,
  time_spent_sec int,
  status       job_status not null default 'queued',
  test_attempt_id uuid,
  created_at   timestamptz default now()
);

create table writing_feedback (
  id            uuid primary key default gen_random_uuid(),
  submission_id uuid unique not null references writing_submissions on delete cascade,
  user_id       uuid not null references profiles on delete cascade,
  score         numeric(5,2) not null,
  max_score     numeric(5,2) not null,
  rubric        jsonb not null,          -- {content:{score,max,comment}, structure:{..}, language:{..}}
  corrections   jsonb not null,          -- [{original, corrected, reason_vi, type}]
  model_answer  text,
  confidence    numeric(3,2),
  agent_run_id  uuid not null,
  created_at    timestamptz default now(),
  check (score <= max_score)
);

-- ===== Mock tests =====
create table mock_tests (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  kind        text not null check (kind in ('full_topik2','section','mini')),
  format      exam_format not null default 'ibt',  -- drives timing, counts, 600/300 scale, cutoffs
  sections    jsonb not null,           -- [{section:'listening', minutes:60}, ...]
  origin      content_origin not null,
  source_reference text,                -- e.g. '제91회 TOPIK II'
  status      content_status not null default 'draft'
);

create table mock_test_items (
  id          uuid primary key default gen_random_uuid(),
  mock_test_id uuid not null references mock_tests on delete cascade,
  exercise_id uuid not null references exercises on delete restrict,
  section     skill not null,
  position    int not null,
  points      numeric(5,2) not null,
  unique (mock_test_id, section, position)
);

create table test_attempts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references profiles on delete cascade,
  mock_test_id uuid not null references mock_tests on delete restrict,
  status      attempt_status not null default 'in_progress',
  started_at  timestamptz not null default now(),
  deadline_at timestamptz not null,     -- server-computed
  submitted_at timestamptz,
  score_listening numeric(5,2), score_reading numeric(5,2), score_writing numeric(5,2),
  score_total numeric(5,2), estimated_level topik_level,
  analysis    jsonb,                    -- Exam Agent output
  agent_run_id uuid
);

create table test_answers (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references profiles on delete cascade,
  attempt_id   uuid not null references test_attempts on delete cascade,
  item_id      uuid not null references mock_test_items on delete restrict,
  response     jsonb,
  is_correct   boolean,
  score        numeric(5,2),
  answered_at  timestamptz default now(),
  unique (attempt_id, item_id)
);

-- ===== AI, notifications, analytics =====
create table agent_runs (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references profiles on delete cascade,
  agent         text not null,           -- 'planner' | 'writing' ...
  provider      ai_provider not null default 'api',
  manual_prompt text,                    -- rendered prompt shown to the user in manual mode
  task          text not null,           -- 'grade_q54' ...
  model         text not null,
  prompt_version text not null,
  input         jsonb not null,
  output        jsonb,
  status        job_status not null default 'queued',
  validation_errors jsonb,
  attempts      int not null default 0,
  input_tokens int, output_tokens int, cache_read_tokens int,
  cost_usd      numeric(10,5),
  latency_ms    int,
  idempotency_key text unique,
  created_at timestamptz default now(), finished_at timestamptz
);
create index on agent_runs (user_id, created_at desc);

create table notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references profiles on delete cascade,
  kind        text not null,             -- 'daily_reminder','review_due','feedback_ready','weekly_report','streak_risk'
  title       text not null,
  body        text,
  link        text,
  read_at     timestamptz,
  pushed_at   timestamptz,
  dedupe_key  text,                      -- e.g. 'daily_reminder:2026-12-05'
  created_at  timestamptz default now(),
  unique (user_id, dedupe_key)
);

create table push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references profiles on delete cascade,
  endpoint   text unique not null,
  p256dh     text not null, auth text not null,
  user_agent text, created_at timestamptz default now()
);

create table progress_snapshots (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references profiles on delete cascade,
  period        text not null check (period in ('day','week','month')),
  period_start  date not null,
  minutes_by_skill jsonb not null,
  accuracy_by_skill jsonb not null,
  words_known   int, grammar_known int,
  streak_days   int,
  predicted_score jsonb,                 -- {listening, reading, writing, total, confidence}
  summary_vi    text,                    -- Progress Agent narrative
  agent_run_id  uuid,
  unique (user_id, period, period_start)
);
```

Added in week 6 (migration 0011, ADR-21): `gks_checklist(id, user_id, fact_id → gks_facts null, title, done_at,
created_at, unique(user_id, fact_id))` with own-rows RLS, and `public.dispatch_cron()` scheduled hourly by pg_cron
(reads Vault secrets `app_url`, `cron_secret`).

## 4. RLS policies (pattern)

```sql
-- helper
create function is_admin() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from profiles where id = auth.uid() and role = 'admin') $$;

-- user-owned tables (repeat for each table with user_id)
alter table daily_tasks enable row level security;
create policy "own rows" on daily_tasks for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- profiles
create policy "self" on profiles for select using (id = auth.uid());
create policy "self update" on profiles for update using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from profiles where id = auth.uid())); -- cannot self-promote

-- catalog tables (lessons, vocabulary, grammar_points, reading_passages, mock_tests, mock_test_items)
create policy "read published" on vocabulary for select to authenticated using (status = 'published' or is_admin());
create policy "admin write"    on vocabulary for all using (is_admin()) with check (is_admin());

-- exercises: shared catalog OR personal
create policy "read" on exercises for select to authenticated
  using ((owner_id is null and status = 'published') or owner_id = auth.uid() or is_admin());
-- answer_key is never sent to the client before submission: exposed through a view/RPC
-- `exercise_public` that omits answer_key; grading happens server-side.

-- audio_assets: metadata readable when published; files via signed URL only (bucket private)
-- agent_runs: user can SELECT own; INSERT/UPDATE only via service role (server).
-- notifications: user can SELECT and UPDATE read_at on own rows.
```

Storage buckets: `audio` (private, admin upload), `writing-attachments` (private, path `user_id/...`, policy `storage.foldername(name)[1] = auth.uid()::text`), `exports` (private).

## 5. Seeds
- `seed/01_profiles_admin.sql` — promote your account to admin after first login (script, not hard-coded id).
- `seed/02_syllabus.sql` — 36-week phase skeleton, ~3,000 TOPIK I–II vocab (CSV import), ~200 grammar points.
- `seed/03_sample_content.sql` — a few published lessons/exercises for local dev.
- Listening/audio seeds contain **metadata only**; audio files are uploaded manually by the admin after rights check.

## 6. Derived views / RPCs
- `v_today(user)` — today's tasks + due card count.
- `rpc_submit_review(card_id, rating)` — FSRS update in TS (route handler), the RPC only for atomic insert of review + card update.
- `v_weekly_minutes`, `v_accuracy_by_skill` for analytics.
