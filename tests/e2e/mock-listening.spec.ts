import { expect, test } from "@playwright/test";
import { promoteToAdmin, signInOnboarded, silentWav } from "./helpers";

test("timed mock test: autosave, server grading, writing via AI inbox, analysis", async ({ page }) => {
  await signInOnboarded(page, "examinee");
  await page.goto("/mock-tests");
  await page.getByRole("button", { name: "Bắt đầu làm bài" }).first().click();
  await expect(page).toHaveURL(/\/mock-tests\/attempt\//);
  await expect(page.getByTestId("exam-timer")).toHaveText(/1[45]:\d\d/);

  await page.getByRole("radio", { name: /일곱 시/ }).click();
  await expect(page.getByText("Đã lưu")).toBeVisible();
  await page.getByRole("button", { name: "Câu sau" }).click();
  await page.getByRole("radio", { name: /회사/ }).click();
  await page.getByRole("button", { name: "Câu sau" }).click();
  await page.getByLabel("Bài làm").fill("조용해서 공부하기 좋습니다");
  await page.waitForTimeout(1200); // debounced autosave
  await page.getByRole("button", { name: "Nộp bài" }).click();

  await expect(page).toHaveURL(/\/mock-tests\/result\//);
  await expect(page.getByText("Tổng điểm: chờ chấm phần viết")).toBeVisible();
  await expect(page.getByText("2/4")).toBeVisible(); // reading: 1 of 2 correct

  // grade the writing item through the manual provider
  await page.goto("/ai");
  await page.getByRole("link", { name: /Chấm bài viết/ }).click();
  await page.getByLabel("Kết quả JSON từ Claude").fill(
    JSON.stringify({
      score: 8,
      maxScore: 10,
      rubric: {
        content: { score: 4, max: 4, comment_vi: "Đúng ý." },
        structure: { score: 2, max: 3, comment_vi: "Ổn." },
        language: { score: 2, max: 3, comment_vi: "Văn phong ổn." },
      },
      corrections: [],
      styleIssues_vi: [],
      modelAnswer_ko: "조용해서 공부하기에 좋습니다",
      confidence: 0.8,
    }),
  );
  await page.getByRole("button", { name: "Kiểm tra và lưu" }).click();
  await expect(page).toHaveURL(/\/writing\/[0-9a-f-]{36}$/);
  await page.goto("/mock-tests");
  await page.getByRole("link", { name: /Bài thi thử mẫu/ }).first().click();
  await expect(page.getByText(/Tổng điểm quy đổi: \d+\/600/)).toBeVisible();
  await expect(page.getByText("8/10").first()).toBeVisible();

  // exam analysis: accuracy must match the data (mcq 1/2)
  await page.getByRole("link", { name: "Phân tích bằng AI (Claude Pro)" }).click();
  const analysis = (acc: number) =>
    JSON.stringify({
      strengths_vi: ["Viết đúng ý."],
      weaknesses: [{ questionType: "mcq", accuracy: acc, advice_vi: "Đọc kỹ chi tiết." }],
      timeManagement_vi: "Còn dư thời gian.",
      nextFocus: [{ skill: "reading", minutesPerDay: 30 }],
      summary_vi: "Khá tốt.",
    });
  await page.getByLabel("Kết quả JSON từ Claude").fill(analysis(0.9));
  await page.getByRole("button", { name: "Kiểm tra và lưu" }).click();
  await expect(page.getByText(/accuracy must be 0.50/)).toBeVisible();
  await page.getByLabel("Kết quả JSON từ Claude").fill(analysis(0.5));
  await page.getByRole("button", { name: "Kiểm tra và lưu" }).click();
  await expect(page.getByText("Khá tốt.")).toBeVisible();
});

test("admin: unverified audio cannot be published; verified audio plays via signed URL", async ({ page }) => {
  const email = await signInOnboarded(page, "admin");
  await promoteToAdmin(email);
  await page.goto("/admin/audio");

  const upload = async (title: string, rights: string) => {
    await page.getByLabel("File audio").setInputFiles({ name: "clip.wav", mimeType: "audio/wav", buffer: silentWav() });
    await expect(page.getByText(/Đã tải lên:/)).toBeVisible();
    await page.getByLabel("Tiêu đề").fill(title);
    await page.getByLabel("Nguồn", { exact: true }).fill("Test fixture (silence)");
    await page.getByLabel("Quyền sử dụng").selectOption(rights);
    await page.getByRole("button", { name: "Lưu bản nháp" }).click();
    await expect(page.getByText(title)).toBeVisible();
  };

  const stamp = Date.now();
  await upload(`unknown-${stamp}`, "unknown");
  await page.getByRole("listitem").filter({ hasText: `unknown-${stamp}` }).getByRole("button", { name: "Xác minh và xuất bản" }).click();
  await expect(page.getByText("Không thể xuất bản: quyền sử dụng chưa hợp lệ.")).toBeVisible();

  await page.goto("/admin/audio");
  await upload(`ok-${stamp}`, "personal_use");
  await page.getByRole("listitem").filter({ hasText: `ok-${stamp}` }).getByRole("button", { name: "Xác minh và xuất bản" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: `ok-${stamp}` }).getByText("published")).toBeVisible();

  await page.goto("/listening");
  await page.getByText(`ok-${stamp}`).click();
  await expect(page.locator("audio")).toHaveAttribute("src", /\/storage\/v1\/object\/sign\/audio\//);
});
