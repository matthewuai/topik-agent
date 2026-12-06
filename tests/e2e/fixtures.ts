import { test as base, expect } from "@playwright/test";

// Production builds stream HTML fast enough that a click can land before React hydrates, and a
// pre-hydration submit of a useActionState form never shows its result. Every page.goto therefore
// waits for the network to go idle (scripts loaded, hydration done) before the test interacts.
export const test = base.extend({
  page: async ({ page }, provide) => {
    const goto = page.goto.bind(page);
    page.goto = async (url, options) => {
      const res = await goto(url, options);
      await page.waitForLoadState("networkidle");
      return res;
    };
    await provide(page);
  },
});

export { expect };
