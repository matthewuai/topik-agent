import { expect, test } from "./fixtures";
import { signInOnboarded } from "./helpers";

test("daily plan → learn words → FSRS review → grammar → reading", async ({ page }) => {
  await signInOnboarded(page, "study");

  // Today lists generated tasks for day 1 of week 1
  await expect(page.getByRole("heading", { name: "Hôm nay" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Học \d+ từ mới/ })).toBeVisible();

  // Learn new words from the vocabulary task, then review them
  await page.getByRole("link", { name: /Học \d+ từ mới/ }).click();
  await expect(page).toHaveURL(/\/vocabulary\/learn\?task=/);
  await expect(page.getByText("안녕하세요")).toBeVisible();
  await page.getByRole("button", { name: /thêm .* vào ôn tập/i }).click();
  await expect(page).toHaveURL(/\/vocabulary\/review/);
  await page.getByRole("button", { name: "Hiện nghĩa" }).click();
  await page.getByRole("button", { name: "Nhớ" }).click();
  await expect(page.getByText(/Thẻ 2\//)).toBeVisible();

  // Typing mode
  await page.getByRole("button", { name: "Gõ từ" }).click();
  await page.getByLabel("Gõ từ tiếng Hàn").fill("sai");
  await page.getByRole("button", { name: "Kiểm tra" }).click();
  await page.getByRole("button", { name: "Quên" }).click();
  await expect(page.getByText(/Thẻ 3\//)).toBeVisible();

  // Finish the task from the timer bar
  await page.getByRole("button", { name: "Hoàn thành nhiệm vụ" }).click();
  await expect(page).toHaveURL(/\/today/);

  // Grammar lesson with a graded practice item
  await page.goto("/grammar/particle-eun-neun");
  await expect(page.getByRole("heading", { name: "N은/는" })).toBeVisible();
  const item = page.getByTestId("mcq").filter({ hasText: "저( ) 학생이에요." });
  await item.getByText("는", { exact: true }).click();
  await item.getByRole("button", { name: "Kiểm tra" }).click();
  await expect(item.getByText("Đúng!")).toBeVisible();
  await page.getByRole("button", { name: "Thêm vào ôn tập" }).click();
  await expect(page.getByText("Đã có trong bộ ôn tập")).toBeVisible();

  // Reading: one right, one wrong, graded on the server
  await page.goto("/reading");
  await page.getByText("민의 하루").click();
  const q = page.getByTestId("mcq");
  await q.nth(0).getByText("일곱 시").click();
  await q.nth(0).getByRole("button", { name: "Kiểm tra" }).click();
  await expect(q.nth(0).getByText("Đúng!")).toBeVisible();
  await q.nth(1).getByText("회사").click();
  await q.nth(1).getByRole("button", { name: "Kiểm tra" }).click();
  await expect(q.nth(1).getByText("Chưa đúng.")).toBeVisible();
});
