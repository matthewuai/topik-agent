-- 0004: shared catalog content (readable when published, writable by admin only)

-- 36-week syllabus skeleton; a user's study_weeks are copied from it when a plan is created
create table public.syllabus_weeks (
  week_number  int primary key check (week_number between 1 and 60),
  phase        text not null,
  level_target public.topik_level not null,
  theme_vi     text not null,
  theme_en     text not null,
  targets      jsonb not null,   -- {new_words, grammar_points, reading_items, listening_items, writing_tasks}
  focus_notes  text
);

create table public.lessons (
  id          uuid primary key default gen_random_uuid(),
  slug        text unique not null,
  level       public.topik_level not null,
  skill       public.skill not null,
  title_ko    text not null,
  title_vi    text not null,
  body        jsonb not null,
  sequence    int,
  origin      public.content_origin not null default 'curated',
  status      public.content_status not null default 'draft',
  agent_run_id uuid references public.agent_runs on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ai_content_traceable check (origin <> 'ai_generated' or agent_run_id is not null or status <> 'published')
);
create trigger lessons_updated_at before update on public.lessons
  for each row execute function public.set_updated_at();

create table public.vocabulary (
  id           uuid primary key default gen_random_uuid(),
  word         text not null,
  hanja        text,
  pos          text,
  meaning_vi   text not null,
  meaning_en   text,
  level        public.topik_level not null,
  frequency_rank int,
  examples     jsonb not null default '[]',   -- [{ko, vi}]
  tags         text[] not null default '{}',
  origin       public.content_origin not null default 'curated',
  status       public.content_status not null default 'draft',
  agent_run_id uuid references public.agent_runs on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (word, pos, meaning_vi)
);
create index vocabulary_level on public.vocabulary (level, frequency_rank);
create trigger vocabulary_updated_at before update on public.vocabulary
  for each row execute function public.set_updated_at();

create table public.grammar_points (
  id           uuid primary key default gen_random_uuid(),
  slug         text unique not null,
  pattern      text not null,
  level        public.topik_level not null,
  meaning_vi   text not null,
  meaning_en   text,
  form_rules   jsonb not null,
  examples     jsonb not null default '[]',
  common_errors jsonb not null default '[]',
  similar_patterns uuid[] not null default '{}',
  sequence     int,
  origin       public.content_origin not null default 'curated',
  status       public.content_status not null default 'draft',
  agent_run_id uuid references public.agent_runs on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (pattern, meaning_vi)
);
create trigger grammar_points_updated_at before update on public.grammar_points
  for each row execute function public.set_updated_at();

create table public.lesson_vocabulary (
  lesson_id uuid references public.lessons on delete cascade,
  vocabulary_id uuid references public.vocabulary on delete cascade,
  primary key (lesson_id, vocabulary_id)
);
create table public.lesson_grammar (
  lesson_id uuid references public.lessons on delete cascade,
  grammar_id uuid references public.grammar_points on delete cascade,
  primary key (lesson_id, grammar_id)
);

-- Listening audio: authorized sources only. Never generated, never modified (checksum).
create table public.audio_assets (
  id              uuid primary key default gen_random_uuid(),
  title           text not null,
  source_name     text not null,
  source_url      text,
  source_reference text,
  level           public.topik_level not null,
  storage_path    text not null,
  duration_sec    int,
  checksum_sha256 text not null check (checksum_sha256 ~ '^[0-9a-f]{64}$'),
  transcript      text,
  transcript_source public.content_origin check (transcript_source is null or transcript_source <> 'ai_generated'),
  rights_status   public.rights_status not null default 'unknown',
  rights_notes    text,
  verified_by     uuid references public.profiles on delete set null,
  verified_at     timestamptz,
  status          public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint publish_requires_rights check (
    status <> 'published'
    or (rights_status in ('personal_use','licensed','public_domain') and verified_at is not null))
);
create trigger audio_assets_updated_at before update on public.audio_assets
  for each row execute function public.set_updated_at();

create table public.reading_passages (
  id          uuid primary key default gen_random_uuid(),
  level       public.topik_level not null,
  title       text,
  text_ko     text not null,
  source_name text,
  origin      public.content_origin not null,
  rights_status public.rights_status not null default 'unknown',
  status      public.content_status not null default 'draft',
  agent_run_id uuid references public.agent_runs on delete set null,
  created_at timestamptz not null default now()
);

create table public.exercises (
  id            uuid primary key default gen_random_uuid(),
  type          public.exercise_type not null,
  skill         public.skill not null,
  level         public.topik_level not null,
  topik_question_no int check (topik_question_no between 1 and 54),
  lesson_id     uuid references public.lessons on delete set null,
  audio_id      uuid references public.audio_assets on delete restrict,
  passage_id    uuid references public.reading_passages on delete restrict,
  prompt        jsonb not null,           -- stem, options, images (no answer)
  answer_key    jsonb,                    -- hidden from clients by column grants (see 0008)
  answer_key_verified_by uuid references public.profiles on delete set null,
  answer_key_verified_at timestamptz,
  explanation   jsonb,                    -- hidden from clients until submission (served by server)
  points        numeric(5,2) not null default 2,
  origin        public.content_origin not null,
  owner_id      uuid references public.profiles on delete cascade,  -- null = shared; set = personal
  status        public.content_status not null default 'draft',
  agent_run_id  uuid references public.agent_runs on delete set null,
  created_at timestamptz not null default now(),
  constraint listening_needs_audio check (skill <> 'listening' or audio_id is not null),
  constraint official_needs_verified_key check (
    origin <> 'official' or status <> 'published' or answer_key_verified_at is not null)
);
create index exercises_lesson on public.exercises (lesson_id);
create index exercises_owner on public.exercises (owner_id) where owner_id is not null;

-- A listening exercise can only be published if its audio is published (rights verified).
create function public.check_listening_audio_published() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'published' and new.audio_id is not null and not exists (
    select 1 from public.audio_assets a where a.id = new.audio_id and a.status = 'published') then
    raise exception 'listening exercise requires published (rights-verified) audio' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger exercises_audio_published before insert or update on public.exercises
  for each row execute function public.check_listening_audio_published();

-- GKS facts: dates/requirements only from admin-curated entries with a source URL
create table public.gks_facts (
  id          uuid primary key default gen_random_uuid(),
  intake      text not null,                -- e.g. '2028-embassy'
  kind        text not null check (kind in ('deadline','requirement','document','info')),
  title_vi    text not null,
  body_vi     text,
  fact_date   date,
  source_url  text not null check (source_url ~ '^https://'),
  verified_at timestamptz,
  status      public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint publish_requires_verification check (status <> 'published' or verified_at is not null)
);
create trigger gks_facts_updated_at before update on public.gks_facts
  for each row execute function public.set_updated_at();
