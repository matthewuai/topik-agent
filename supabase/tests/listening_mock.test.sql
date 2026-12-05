-- pgTAP: week 5 rules (listening rights, mock-test integrity)
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

insert into auth.users (id, email, aud, role, raw_user_meta_data)
values ('44444444-4444-4444-8444-444444444444', 'c@example.com', 'authenticated', 'authenticated', '{}');

-- draft audio with unknown rights
insert into public.audio_assets (id, title, source_name, level, storage_path, checksum_sha256)
values ('55555555-5555-4555-8555-555555555555', 'draft clip', 'my book', 'topik2_3', 'x.mp3', repeat('b', 64));

select throws_ok(
  $$ update public.audio_assets set status = 'published', rights_status = 'personal_use'
     where id = '55555555-5555-4555-8555-555555555555' $$,
  '23514', null, 'audio with rights but no verification cannot be published');

select throws_ok(
  $$ update public.audio_assets set status = 'published', rights_status = 'unknown', verified_at = now()
     where id = '55555555-5555-4555-8555-555555555555' $$,
  '23514', null, 'audio with unknown rights cannot be published even if verified');

select throws_ok(
  $$ update public.audio_assets set transcript = 'x', transcript_source = 'ai_generated'
     where id = '55555555-5555-4555-8555-555555555555' $$,
  '23514', null, 'transcripts can never be AI-generated');

select throws_ok(
  $$ insert into public.exercises (type, skill, level, audio_id, prompt, answer_key, origin, status)
     values ('mcq', 'listening', 'topik2_3', '55555555-5555-4555-8555-555555555555', '{}', '{"correct":[0]}', 'curated', 'published') $$,
  '23514', null, 'listening exercise cannot be published while its audio is unpublished');

select lives_ok(
  $$ update public.audio_assets set status = 'published', rights_status = 'personal_use', verified_at = now()
     where id = '55555555-5555-4555-8555-555555555555' $$,
  'verified personal-use audio can be published');

select throws_ok(
  $$ insert into public.exercises (type, skill, level, audio_id, prompt, answer_key, origin, status)
     values ('mcq', 'listening', 'topik2_3', '55555555-5555-4555-8555-555555555555', '{}', '{"correct":[0]}', 'official', 'published') $$,
  '23514', null, 'official items need a verified answer key to be published');

insert into public.mock_tests (id, title, kind, format, sections, origin, status)
values ('66666666-6666-4666-8666-666666666666', 'mini', 'mini', 'ibt', '[{"skill":"reading","minutes":10}]', 'curated', 'published');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-8444-444444444444","role":"authenticated"}', true);

select throws_ok(
  $$ insert into public.test_attempts (user_id, mock_test_id, deadline_at)
     values ('44444444-4444-4444-8444-444444444444', '66666666-6666-4666-8666-666666666666', now() + interval '1 day') $$,
  '42501', null, 'learners cannot create attempts (server sets deadlines)');

select is((select count(*)::int from public.audio_assets where id = '55555555-5555-4555-8555-555555555555'), 1,
  'learners can see published audio metadata');

select * from finish();
rollback;
