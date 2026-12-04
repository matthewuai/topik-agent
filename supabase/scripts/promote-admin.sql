-- Run once in the Supabase SQL editor after your first login, replacing the email.
-- Admins can publish content and verify audio rights / answer keys.
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'YOUR_EMAIL_HERE');
