-- 0011: hourly dispatcher via pg_cron + pg_net (Vercel Hobby only allows daily crons),
-- and the learner's GKS checklist.

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

-- Calls the app's /api/cron/dispatch with the shared secret. Both values live in Supabase Vault
-- (names: app_url, cron_secret) and are set once by the owner; without them this is a no-op.
create function public.dispatch_cron() returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_url text;
  v_secret text;
begin
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'app_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'cron_secret';
  if v_url is null or v_secret is null then
    return;
  end if;
  perform net.http_post(
    url := rtrim(v_url, '/') || '/api/cron/dispatch',
    headers := jsonb_build_object('Authorization', 'Bearer ' || v_secret, 'Content-Type', 'application/json'),
    body := '{}'::jsonb,
    timeout_milliseconds := 55000
  );
end $$;
revoke execute on function public.dispatch_cron() from public, anon, authenticated;

-- minute 5 of every hour (avoids the top-of-hour rush)
select cron.schedule('topik-dispatch-hourly', '5 * * * *', $$select public.dispatch_cron()$$);

-- ---------- GKS checklist (learner-owned) ----------
create table public.gks_checklist (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles on delete cascade,
  fact_id    uuid references public.gks_facts on delete cascade,
  title      text not null check (char_length(title) between 1 and 200),
  done_at    timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, fact_id)
);
alter table public.gks_checklist enable row level security;
create policy "own rows" on public.gks_checklist for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.gks_checklist from anon;
