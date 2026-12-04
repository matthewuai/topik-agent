-- 0010: tighten EXECUTE on SECURITY DEFINER functions (Supabase security advisor)
-- handle_new_user only runs as the auth.users trigger; nobody should call it directly.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
-- is_admin() is used inside RLS policies, which run as the signed-in user, so
-- `authenticated` keeps EXECUTE; it only reveals whether the caller is an admin.
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
