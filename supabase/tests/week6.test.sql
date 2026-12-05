-- pgTAP: week 6 (GKS checklist RLS, cron function locked down)
begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

insert into auth.users (id, email, aud, role, raw_user_meta_data)
values ('77777777-7777-4777-8777-777777777777', 'd@example.com', 'authenticated', 'authenticated', '{}'),
       ('88888888-8888-4888-8888-888888888888', 'e@example.com', 'authenticated', 'authenticated', '{}');
insert into public.gks_checklist (user_id, title) values ('88888888-8888-4888-8888-888888888888', 'E passport');

select ok(exists (select 1 from cron.job where jobname = 'topik-dispatch-hourly'), 'hourly dispatcher is scheduled');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"77777777-7777-4777-8777-777777777777","role":"authenticated"}', true);

select is((select count(*)::int from public.gks_checklist), 0, 'D cannot see E''s checklist');
select lives_ok($$ insert into public.gks_checklist (user_id, title) values ('77777777-7777-4777-8777-777777777777', 'TOPIK certificate') $$, 'D can add own item');
select throws_ok($$ insert into public.gks_checklist (user_id, title) values ('88888888-8888-4888-8888-888888888888', 'x') $$, '42501', null, 'D cannot add items for E');
select throws_ok($$ select public.dispatch_cron() $$, '42501', null, 'learners cannot trigger the dispatcher');

select * from finish();
rollback;
