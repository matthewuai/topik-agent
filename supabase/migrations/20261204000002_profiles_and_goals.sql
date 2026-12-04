-- 0002: profiles (1:1 with auth.users), learning goals, admin helper
create table public.profiles (
  id              uuid primary key references auth.users on delete cascade,
  display_name    text,
  role            public.user_role not null default 'learner',
  timezone        text not null default 'Asia/Ho_Chi_Minh',
  ui_locale       text not null default 'vi' check (ui_locale in ('vi','en')),
  daily_minutes   int  not null default 120 check (daily_minutes between 15 and 300),
  reminder_time   time not null default '19:00',
  current_level   public.topik_level not null default 'topik1_1',
  exam_format     public.exam_format not null default 'ibt',
  -- 0 = manual-only AI (copy prompt to claude.ai, paste JSON back). Current choice.
  ai_monthly_cap_usd numeric(6,2) not null default 0 check (ai_monthly_cap_usd >= 0),
  ai_provider_overrides jsonb not null default '{}',
  onboarded_at    timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- security definer so policies can call it without recursing into profiles RLS
create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin')
$$;

-- a learner can never change their own role; only service role / SQL editor can promote
create function public.prevent_role_change() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.role is distinct from old.role
     and coalesce(auth.role(), '') in ('authenticated', 'anon') then
    raise exception 'role can only be changed by an administrator' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger profiles_prevent_role_change before update on public.profiles
  for each row execute function public.prevent_role_change();

-- create a profile row for every new auth user
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create table public.learning_goals (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles on delete cascade,
  target_level  public.topik_level not null default 'topik2_4',
  exam_format   public.exam_format not null default 'ibt',
  target_score  int check (target_score between 0 and 600),  -- IBT 300–340/600; PBT 155–175/300
  target_score_breakdown jsonb,                               -- {listening, reading, writing}
  exam_date     date,
  gks_intake    text,                                         -- e.g. '2028-embassy'
  is_active     boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint pbt_score_scale check (exam_format <> 'pbt' or target_score is null or target_score <= 300)
);
create unique index one_active_goal on public.learning_goals(user_id) where is_active;
create trigger learning_goals_updated_at before update on public.learning_goals
  for each row execute function public.set_updated_at();
