import { expect, test } from "@playwright/test";
import { signIn, uniqueEmail } from "./helpers";

test("signed-out visitors are sent to login", async ({ page }) => {
  await page.goto("/today");
  await expect(page).toHaveURL(/\/login\?next=%2Ftoday/);
});

test("sign up → onboard → empty Today → settings → sign out", async ({ page }) => {
  await signIn(page, uniqueEmail("auth"));
  await expect(page).toHaveURL(/\/onboarding/);

  await page.getByLabel(/tên hiển thị/i).fill("Learner");
  await page.getByLabel(/điểm mục tiêu/i).fill("330");
  await page.getByRole("button", { name: "Bắt đầu" }).click();

  await expect(page).toHaveURL(/\/today/);
  await expect(page.getByRole("heading", { name: "Hôm nay" })).toBeVisible();

  await page.getByRole("link", { name: "Cài đặt" }).first().click();
  await expect(page.getByLabel(/điểm mục tiêu/i)).toHaveValue("330");
  await page.getByLabel(/số phút học/i).fill("90");
  await page.getByRole("button", { name: "Lưu" }).click();
  await expect(page.getByText("Đã lưu.")).toBeVisible();

  await page.getByRole("button", { name: "Đăng xuất" }).first().click();
  await expect(page).toHaveURL(/\/login/);
});
