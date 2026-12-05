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
