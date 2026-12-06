import { expect, type Page } from "@playwright/test";

const MAILPIT = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";

type MailpitList = { messages: { ID: string; To: { Address: string }[] }[] };

/** Polls local Mailpit for the newest email to `email` and returns its sign-in link. */
async function magicLinkFor(email: string): Promise<string> {
  for (let i = 0; i < 30; i++) {
    const list = (await (await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`)).json()) as MailpitList;
    const id = list.messages[0]?.ID;
    if (id) {
      const msg = (await (await fetch(`${MAILPIT}/api/v1/message/${id}`)).json()) as { Text: string };
      const link = msg.Text.match(/https?:\/\/\S+verify\S+/)?.[0];
      if (link) return link.replace(/[)\]>]+$/, "");
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`no magic link for ${email}`);
}

export function uniqueEmail(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.test`;
}

/** Signs in through the real magic-link flow. Lands on /onboarding for a new user. */
export async function signIn(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: /gửi link|send sign-in link/i }).click();
  await expect(page.getByRole("status")).toBeVisible();
  await page.goto(await magicLinkFor(email));
}

/** Signs in a fresh user and completes onboarding with defaults. */
export async function signInOnboarded(page: Page, prefix = "learner") {
  const email = uniqueEmail(prefix);
  await signIn(page, email);
  await expect(page).toHaveURL(/\/onboarding/);
  await page.getByRole("button", { name: /bắt đầu|start/i }).click();
  await expect(page).toHaveURL(/\/today/);
  return email;
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";

/** Promotes a user to admin with the local service-role key (the role trigger allows service role). */
export async function promoteToAdmin(email: string) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is required for admin e2e tests");
  const headers = { apikey: key, Authorization: `Bearer ${key}`, "content-type": "application/json" };
  const users = (await (await fetch(`${SUPABASE_URL}/auth/v1/admin/users?per_page=1000`, { headers })).json()) as { users: { id: string; email: string }[] };
  const user = users.users.find((u) => u.email === email);
  if (!user) throw new Error(`user ${email} not found`);
  const r = await fetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${user.id}`, { method: "PATCH", headers, body: JSON.stringify({ role: "admin" }) });
  if (!r.ok) throw new Error(`promote failed: ${r.status}`);
}

/** A tiny valid WAV file (silence) to exercise the upload path. Not real listening content. */
export function silentWav(seconds = 1, rate = 8000): Buffer {
  const n = seconds * rate;
  const b = Buffer.alloc(44 + n);
  b.write("RIFF", 0);
  b.writeUInt32LE(36 + n, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24);
  b.writeUInt32LE(rate, 28);
  b.writeUInt16LE(1, 32);
  b.writeUInt16LE(8, 34);
  b.write("data", 36);
  b.writeUInt32LE(n, 40);
  b.fill(128, 44);
  return b;
}
