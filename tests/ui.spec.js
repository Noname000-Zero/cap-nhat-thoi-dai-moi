import { test, expect } from "@playwright/test";
import { mkdirSync } from "node:fs";
mkdirSync("artifacts", { recursive: true });
for (const width of [1366, 375]) {
  test(`Giao diện ${width}px: điều hướng, hồ sơ, tiến độ, cập nhật`, async ({
    page,
    request,
  }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 900 });
    const old = await (await request.get("/api/state")).json();
    try {
      await page.goto("/");
      await expect(page.getByRole("heading", { level: 1 })).toContainText(
        "Bắt nhịp thay đổi",
      );
      await page.screenshot({
        path: `artifacts/home-${width}.png`,
        fullPage: true,
      });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBeTruthy();
      await page.locator('nav a[href="#skills"]').click();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        "Kỹ năng & bằng chứng",
      );
      await page.locator("main .skill summary").first().click();
      await expect(
        page.locator("main .skill").first().locator(".evidence a").first(),
      ).toBeVisible();
      await page.locator('nav a[href="#forecasts"]').click();
      await expect(page.locator("main")).toContainText("12 THÁNG TỚI");
      await page.locator('nav a[href="#plan"]').click();
      await page.locator(".profile summary").click();
      await page.locator('[name="hours"]').fill("2");
      await page.locator('[name="direction"]').selectOption("appsec");
      await page.locator('[name="known"]').fill("HTTP");
      await page
        .getByRole("button", { name: "Lưu & điều chỉnh kế hoạch" })
        .click();
      await expect(page.locator(".week").first()).toContainText("2 giờ / tuần");
      const check = page.locator('[data-week="appsec-1"]');
      await check.check();
      await expect(page.locator("#toast")).toContainText("Đã lưu tiến độ");
      await page.reload();
      await expect(page.locator('[data-week="appsec-1"]')).toBeChecked();
      await page.screenshot({
        path: `artifacts/plan-${width}.png`,
        fullPage: true,
      });
      await page.locator('nav a[href="#sources"]').click();
      await expect(page.locator(".source-list .card")).toHaveCount(11);
      await page.locator(".source-list summary").first().click();
      await expect(
        page.locator(".source-list .evidence a").first(),
      ).toBeVisible();
      await page.locator("#search").fill("NIST");
      await expect(page.locator("#records")).toContainText("NIST");
      await page.getByRole("button", { name: "Cập nhật ngay" }).click();
      await expect(
        page.getByRole("button", { name: "Cập nhật ngay" }),
      ).toBeEnabled({ timeout: 30000 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBeTruthy();
      expect(errors).toEqual([]);
    } finally {
      const headers = { Origin: "http://127.0.0.1:4317" };
      await request.post("/api/profile", { headers, data: old.profile });
      await request.post("/api/progress", {
        headers,
        data: { id: "appsec-1", done: !!old.completed["appsec-1"] },
      });
    }
  });
}
test("API từ chối ghi khác origin và hồ sơ sai", async ({ request }) => {
  expect((await request.post("/api/profile", { data: {} })).status()).toBe(403);
  expect(
    (
      await request.post("/api/profile", {
        headers: { Origin: "http://127.0.0.1:4317" },
        data: { hours: -1 },
      })
    ).status(),
  ).toBe(400);
});
