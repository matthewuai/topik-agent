-- 0008: row level security on every table + column grants
-- Rule: user-owned rows are visible only to their owner; catalog rows are readable
-- when published and writable only by admins. Server-written tables (scores, AI output)
-- are read-only for learners: the server writes them with the service role and always
-- filters by user_id explicitly.

do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- ---------- profiles ----------
create policy "profiles: read self or admin" on public.profiles
  for select to authenticated using (id = (select auth.uid()) or (select public.is_admin()));
create policy "profiles: update self" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
-- inserts happen via the on_auth_user_created trigger; role changes are blocked by trigger

-- ---------- user-owned, full CRUD by owner ----------
do $$
declare t text;
begin
  foreach t in array array[
    'learning_goals','study_plans','study_weeks','daily_tasks','study_sessions',
    'vocabulary_cards','push_subscriptions'
  ] loop
    execute format(
      'create policy "own rows" on public.%I for all to authenticated
         using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

-- ---------- user-owned, read-only for owner (server writes) ----------
do $$
declare t text;
begin
  foreach t in array array[
    'exercise_attempts','writing_feedback','test_attempts','test_answers',
    'progress_snapshots','agent_runs'
  ] loop
    execute format(
      'create policy "own rows read" on public.%I for select to authenticated
         using (user_id = (select auth.uid()))', t);
  end loop;
end $$;

-- review log: append-only
create policy "own reviews read" on public.vocabulary_reviews
  for select to authenticated using (user_id = (select auth.uid()));
create policy "own reviews insert" on public.vocabulary_reviews
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.vocabulary_cards c where c.id = card_id and c.user_id = (select auth.uid())));

-- writing: learner submits text; status/agent fields are set by the server
create policy "own submissions read" on public.writing_submissions
  for select to authenticated using (user_id = (select auth.uid()));
create policy "own submissions insert" on public.writing_submissions
  for insert to authenticated with check (user_id = (select auth.uid()) and status = 'queued' and agent_run_id is null);

-- notifications: read own, mark as read (column grant below limits updates to read_at)
create policy "own notifications read" on public.notifications
  for select to authenticated using (user_id = (select auth.uid()));
create policy "own notifications mark read" on public.notifications
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke update on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;

-- ---------- catalog: read published, admin writes ----------
do $$
declare t text;
begin
  foreach t in array array[
    'lessons','vocabulary','grammar_points','audio_assets','reading_passages','mock_tests','gks_facts'
  ] loop
    execute format(
      'create policy "read published" on public.%I for select to authenticated
         using (status = ''published'' or (select public.is_admin()))', t);
    execute format(
      'create policy "admin write" on public.%I for all to authenticated
         using ((select public.is_admin())) with check ((select public.is_admin()))', t);
  end loop;
end $$;

create policy "read syllabus" on public.syllabus_weeks for select to authenticated using (true);
create policy "admin write" on public.syllabus_weeks for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "read links" on public.lesson_vocabulary for select to authenticated using (true);
create policy "admin write" on public.lesson_vocabulary for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "read links" on public.lesson_grammar for select to authenticated using (true);
create policy "admin write" on public.lesson_grammar for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "read items of published tests" on public.mock_test_items for select to authenticated
  using (exists (select 1 from public.mock_tests m where m.id = mock_test_id and m.status = 'published')
         or (select public.is_admin()));
create policy "admin write" on public.mock_test_items for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- exercises: shared published catalog OR the learner's own personal items
create policy "read exercises" on public.exercises for select to authenticated
  using ((owner_id is null and status = 'published') or owner_id = (select auth.uid()) or (select public.is_admin()));
create policy "admin write" on public.exercises for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- answer keys and explanations never reach the browser before submission:
-- authenticated/anon may select every column except these two; the server reads them
-- with the service role after grading.
revoke select on public.exercises from anon, authenticated;
grant select (id, type, skill, level, topik_question_no, lesson_id, audio_id, passage_id, prompt,
              points, origin, owner_id, status, agent_run_id, created_at, answer_key_verified_at)
  on public.exercises to authenticated;

-- anon never touches app data
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('revoke all on public.%I from anon', t);
  end loop;
end $$;
