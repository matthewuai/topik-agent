-- pgTAP: run with `supabase test db`
begin;
create extension if not exists pgtap with schema extensions;
select plan(21);

-- every public table has RLS enabled
select is(
  (select count(*)::int from pg_tables where schemaname = 'public' and not rowsecurity),
  0, 'RLS is enabled on every public table');

-- two learners
insert into auth.users (id, email, aud, role, raw_user_meta_data)
values ('11111111-1111-4111-8111-111111111111', 'a@example.com', 'authenticated', 'authenticated', '{}'),
       ('22222222-2222-4222-8222-222222222222', 'b@example.com', 'authenticated', 'authenticated', '{}');

select is((select count(*)::int from public.profiles
           where id in ('11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222')),
          2, 'profile rows are created by the auth trigger');

-- data owned by user B (inserted as superuser)
insert into public.learning_goals (id, user_id, target_score, gks_intake)
values ('33333333-3333-4333-8333-333333333333', '22222222-2222-4222-8222-222222222222', 320, '2028-embassy');
insert into public.notifications (user_id, kind, title, dedupe_key)
values ('22222222-2222-4222-8222-222222222222', 'daily_reminder', 'B reminder', 'daily_reminder:2026-12-05');
insert into public.agent_runs (user_id, agent, task, model, prompt_version, input)
values ('22222222-2222-4222-8222-222222222222', 'writing', 'grade_q54', 'manual', 'v1', '{}');
insert into public.exercises (type, skill, level, prompt, answer_key, origin, status)
values ('mcq', 'reading', 'topik1_1', '{"stem_ko":"draft"}', '{"correct":[0]}', 'curated', 'draft');

-- act as user A
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);

select is((select count(*)::int from public.profiles), 1, 'A sees only their own profile');
select is((select count(*)::int from public.learning_goals), 0, 'A cannot read B''s goals');
select is((select count(*)::int from public.notifications), 0, 'A cannot read B''s notifications');
select is((select count(*)::int from public.agent_runs), 0, 'A cannot read B''s agent runs');

select throws_ok(
  $$ insert into public.learning_goals (user_id, target_score) values ('22222222-2222-4222-8222-222222222222', 300) $$,
  '42501', null, 'A cannot insert a goal for B');

select lives_ok(
  $$ insert into public.learning_goals (user_id, target_score, gks_intake) values ('11111111-1111-4111-8111-111111111111', 320, '2028-embassy') $$,
  'A can insert their own goal');

update public.learning_goals set target_score = 0 where id = '33333333-3333-4333-8333-333333333333';
select is((select count(*)::int from public.learning_goals), 1, 'A''s update of B''s goal touched nothing visible');

select throws_ok(
  $$ update public.profiles set role = 'admin' where id = '11111111-1111-4111-8111-111111111111' $$,
  '42501', null, 'A cannot promote themselves to admin');

select throws_ok(
  $$ insert into public.agent_runs (user_id, agent, task, model, prompt_version, input)
     values ('11111111-1111-4111-8111-111111111111', 'writing', 'x', 'manual', 'v1', '{}') $$,
  '42501', null, 'learners cannot write agent_runs directly (server only)');

select throws_ok(
  $$ insert into public.vocabulary (word, meaning_vi, level) values ('테스트', 'thử', 'topik1_1') $$,
  '42501', null, 'learners cannot write catalog content');

select ok((select count(*) from public.vocabulary) > 300, 'A can read published vocabulary');
select is((select count(*)::int from public.syllabus_weeks), 36, 'A can read the 36-week syllabus');
select is((select count(*)::int from public.exercises where status = 'draft'), 0, 'draft exercises are hidden');

select throws_ok($$ select answer_key from public.exercises limit 1 $$,
  '42501', null, 'answer keys are not readable by learners');
select lives_ok($$ select id, prompt from public.exercises limit 1 $$, 'exercise prompts are readable');

-- anon sees nothing
reset role;
set local role anon;
select throws_ok($$ select count(*) from public.vocabulary $$, '42501', null, 'anon has no access to app tables');

reset role;
-- publish constraint: audio needs verified rights
select throws_ok(
  $$ insert into public.audio_assets (title, source_name, level, storage_path, checksum_sha256, status)
     values ('x', 'y', 'topik2_3', 'audio/x.mp3', repeat('a', 64), 'published') $$,
  '23514', null, 'audio cannot be published without verified rights');

select ok(not has_function_privilege('authenticated', 'public.handle_new_user()', 'execute'),
  'signed-in users cannot call handle_new_user()');
select ok(not has_function_privilege('anon', 'public.is_admin()', 'execute'),
  'anon cannot call is_admin()');

select * from finish();
rollback;
