-- 0001: extensions, enums, shared helpers
create extension if not exists pgcrypto with schema extensions;

create type public.user_role      as enum ('learner','admin');
create type public.skill          as enum ('vocabulary','grammar','listening','reading','writing','review');
create type public.content_status as enum ('draft','in_review','published','archived');
create type public.content_origin as enum ('curated','official','ai_generated');
create type public.rights_status  as enum ('unknown','personal_use','licensed','public_domain','prohibited');
create type public.task_status    as enum ('pending','in_progress','done','skipped');
create type public.exercise_type  as enum (
  'mcq','fill_blank','ordering','short_answer','word_insertion','sentence_insertion','drag_drop',
  'writing_51_52','writing_53','writing_54','writing_ibt_short','writing_ibt_essay','typing_drill');
create type public.exam_format    as enum ('ibt','pbt');
create type public.ai_provider    as enum ('api','manual');
create type public.job_status     as enum ('queued','running','awaiting_manual','succeeded','failed','invalid_output');
create type public.attempt_status as enum ('in_progress','submitted','graded','abandoned');
create type public.topik_level    as enum ('topik1_1','topik1_2','topik2_3','topik2_4','topik2_5','topik2_6');

-- keeps updated_at current on every UPDATE
create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
