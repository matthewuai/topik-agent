# 09 — Production setup (one-time, owner only)

Everything else deploys automatically: Vercel builds `main`, and the "Deploy database" workflow applies new
migrations and seeds on merge. These steps need secrets, so the owner does them once.

## 1. Vercel environment variables (Project → Settings → Environment Variables, Production)

| Name | Value | Needed for |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | already set | everything |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API keys → `service_role` / secret key | grading, AI results, mock tests, cron, admin |
| `CRON_SECRET` | random, ≥ 32 chars: `openssl rand -hex 32` | `/api/cron/dispatch` (Vercel sends it automatically to its cron) |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | `npx web-push generate-vapid-keys` | Web Push (optional) |
| `VAPID_SUBJECT` | `mailto:<your email>` | Web Push (optional) |

Redeploy after adding them (Deployments → ⋯ → Redeploy).

## 2. Supabase Auth URLs

Authentication → URL Configuration: **Site URL** `https://topik-agent.vercel.app`, **Redirect URLs** add
`https://topik-agent.vercel.app/auth/callback`.

## 3. Hourly dispatcher secrets (Supabase Vault)

SQL Editor, run once (use the **same** `CRON_SECRET` as Vercel):

```sql
select vault.create_secret('https://topik-agent.vercel.app', 'app_url');
select vault.create_secret('<CRON_SECRET>', 'cron_secret');
```

Check: `select * from cron.job;` lists `topik-dispatch-hourly`; after the next hh:05,
`select status_code from net._http_response order by created desc limit 1;` is `200`.

## 4. Make your account admin

Sign in once, then run `supabase/scripts/promote-admin.sql` in the SQL Editor with your email.
Admin pages: `/admin` (audio, items, mock tests, GKS facts).

## 5. Rotation

`SUPABASE_ACCESS_TOKEN` (GitHub secret for the DB workflow) expires around 2027-03-04. If `CRON_SECRET` changes,
update it in both Vercel and Vault (`select vault.update_secret(id, '<new>') from vault.secrets where name = 'cron_secret';`).

## 6. Admin "System setup" page

`/admin/setup` shows which server settings are present (booleans only), generates VAPID keys and a new
`CRON_SECRET` **in the browser** (Web Crypto; nothing is sent to the server), prints the Vault update SQL for the
new secret, and sends the admin a test notification (in-app + push when VAPID is set).
