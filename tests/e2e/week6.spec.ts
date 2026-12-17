import { readFileSync } from "node:fs";
import { expect, test } from "./fixtures";
import { promoteToAdmin, signInOnboarded } from "./helpers";

test("cron dispatch requires the shared secret and runs for onboarded learners", async ({ page, request }) => {
  await signInOnboarded(page, "cron");
  expect((await request.post("/api/cron/dispatch")).status()).toBe(401);
  expect((await request.post("/api/cron/dispatch", { headers: { authorization: "Bearer wrong" } })).status()).toBe(401);
  const ok = await request.post("/api/cron/dispatch", { headers: { authorization: `Bearer ${process.env.CRON_SECRET}` } });
  expect(ok.status()).toBe(200);
  const body = (await ok.json()) as { users: number; failed: number };
  expect(body.users).toBeGreaterThan(0);
  expect(body.failed).toBe(0);
});

test("progress, notifications, export and GKS checklist", async ({ page }) => {
  const email = await signInOnboarded(page, "gks");
  // Motivation layer on Today: streak, level, word of the day, 36-week journey
  await expect(page.getByText("Cấp 1")).toBeVisible();
  await expect(page.getByText("Từ của ngày")).toBeVisible();
  await expect(page.getByText("Tuần 1/36")).toBeVisible();

  await page.goto("/progress");
  await expect(page.getByRole("heading", { name: "Tiến độ" })).toBeVisible();
  await expect(page.getByText("Chuỗi ngày học")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Lịch học" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Huy hiệu" })).toBeVisible();
  await expect(page.getByText("Đã mở 0/14")).toBeVisible();
  await page.getByText("Xem dạng bảng").click();
  await expect(page.getByRole("table")).toBeVisible();

  await page.goto("/notifications");
  await expect(page.getByRole("heading", { name: "Thông báo" })).toBeVisible();

  await page.goto("/settings");
  // A registered push worker (scoped to /push/) must not interfere with server actions on app pages
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/push/" });
    for (let i = 0; i < 50 && !reg.active; i++) await new Promise((r) => setTimeout(r, 100));
  });
  await page.getByRole("button", { name: "Lưu" }).click();
  await expect(page.getByText("Đã lưu.")).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Tải file JSON" }).click();
  const file = await (await download).path();
  const data = JSON.parse(readFileSync(file, "utf8")) as { format: string; profile: { id: string }; tables: Record<string, unknown[]> };
  expect(data.format).toBe("topik-agent-export/v1");
  expect(data.tables.daily_tasks?.length).toBeGreaterThan(0);

  // Admin adds a verified fact with a source; learner sees it and tracks it
  await promoteToAdmin(email);
  await page.goto("/admin/setup");
  await expect(page.getByRole("heading", { name: "Cài đặt hệ thống" })).toBeVisible();
  await page.getByRole("button", { name: "Tạo khoá thông báo đẩy (VAPID)" }).click();
  await expect(page.getByRole("button", { name: "Sao chép" })).toHaveCount(3);
  await page.getByRole("button", { name: "Gửi thông báo thử cho tôi" }).click();
  await expect(page).toHaveURL(/\/notifications/);
  await expect(page.getByText("Thông báo thử từ trang Cài đặt hệ thống.")).toBeVisible();

  await page.goto("/admin/gks");
  const title = `Hạn nộp hồ sơ ${Date.now()}`;
  await page.getByLabel("Tiêu đề").fill(title);
  await page.getByLabel("Loại").selectOption("deadline");
  await page.getByLabel("Ngày", { exact: true }).fill("2027-10-01");
  await page.getByLabel("URL nguồn").fill("https://www.studyinkorea.go.kr/");
  await page.getByLabel(/Tôi đã kiểm tra/).check();
  await page.getByRole("button", { name: "Lưu bản nháp" }).click();
  await expect(page.getByText("Đã lưu.")).toBeVisible();

  await page.goto("/gks");
  const card = page.locator("li").filter({ hasText: title });
  await expect(card).toBeVisible();
  await expect(card.getByRole("link", { name: /Nguồn/ })).toHaveAttribute("href", "https://www.studyinkorea.go.kr/");
  await card.getByRole("button", { name: "Thêm vào danh sách" }).click();
  await expect(page.getByText(/Danh sách chuẩn bị \(0\/\d+\)/)).toBeVisible();
  await page.getByRole("button", { name: "Đánh dấu xong" }).first().click();
  await expect(page.getByText(/Danh sách chuẩn bị \(1\/\d+\)/)).toBeVisible();
});
