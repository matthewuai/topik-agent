import { expect, test } from "@playwright/test";
import { signInOnboarded } from "./helpers";

const ANSWER = "요즘 사람들은 책을 잘 안 읽어요. 스마트폰을 많이 사용하기 때문이다.";

function gradeJson(overrides: Record<string, unknown> = {}) {
  return JSON.stringify({
    score: 18,
    maxScore: 30,
    rubric: {
      content: { score: 7, max: 12, comment_vi: "Thiếu số liệu." },
      structure: { score: 6, max: 9, comment_vi: "Thiếu kết luận." },
      language: { score: 5, max: 9, comment_vi: "Trộn văn phong." },
    },
    corrections: [{ original: "읽어요", corrected: "읽는다", type: "register", reason_vi: "Câu 53 dùng đuôi -다." }],
    styleIssues_vi: ["Dùng -아요 trong bài viết."],
    modelAnswer_ko: "최근 조사에 따르면 20대의 독서 시간이 크게 줄어든 것으로 나타났다. ".repeat(6).slice(0, 250),
    confidence: 0.7,
    ...overrides,
  });
}

test("writing → manual Claude Pro grading: invalid paste rejected, valid paste saved", async ({ page }) => {
  await signInOnboarded(page, "writer");
  await page.goto("/writing/new");
  await page.getByLabel("Dạng câu").selectOption("writing_53");
  await page.getByLabel("Đề bài").fill("다음 그래프를 보고 20대의 독서 시간 변화에 대해 쓰십시오.");
  await page.getByLabel("Bài làm").fill(ANSWER);
  await expect(page.getByText(/ký tự \(yêu cầu 200–300\)/)).toBeVisible();
  await page.getByRole("button", { name: "Gửi chấm" }).click();

  await expect(page).toHaveURL(/\/ai\/[0-9a-f-]{36}/);
  await expect(page.getByRole("heading", { name: "Chấm bài viết" })).toBeVisible();
  await page.getByText("Xem câu lệnh").click();
  await expect(page.locator("pre")).toContainText("<learner_answer>".replace("learner_answer", "input"));

  // semantically invalid: rubric does not add up → not persisted, repair prompt offered
  await page.getByLabel("Kết quả JSON từ Claude").fill("```json\n" + gradeJson({ score: 25 }) + "\n```");
  await page.getByRole("button", { name: "Kiểm tra và lưu" }).click();
  await expect(page.getByText(/rubric scores must add up to score/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Sao chép câu lệnh sửa lỗi" })).toBeVisible();

  // repaired paste is accepted
  await page.getByLabel("Kết quả JSON từ Claude").fill(gradeJson());
  await page.getByRole("button", { name: "Kiểm tra và lưu" }).click();
  await expect(page).toHaveURL(/\/writing\/[0-9a-f-]{36}$/);
  await expect(page.getByText("Điểm: 18/30")).toBeVisible();
  await expect(page.getByText("읽는다")).toBeVisible();

  // the inbox shows it as done
  await page.goto("/ai");
  await expect(page.getByRole("cell", { name: "writing/grade.v1" })).toBeVisible();
});
