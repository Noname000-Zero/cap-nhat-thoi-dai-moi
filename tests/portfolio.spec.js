import { test, expect } from "@playwright/test";
for (const width of [1366, 375])
  test(`Thư viện và hồ sơ CV ${width}px`, async ({ page, context }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/#resources");
    await expect(page.locator(".resource-card")).toHaveCount(5);
    await expect(page.locator("main")).toContainText(
      "Chưa xác minh miễn phí/trả phí",
    );
    await expect(page.locator("main")).toContainText("US$7.99");
    await page.screenshot({
      path: `artifacts/library-${width}.png`,
      fullPage: true,
    });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
    await page.locator('nav a[href="#plan"]').click();
    await expect(page.locator("[data-capture]")).toHaveCount(4);
    await page.locator("[data-capture]").first().click();
    const form = page.locator("#project-form");
    await expect(form).toBeVisible();
    await expect(form.locator('[name="contribution"]')).toHaveValue("");
    await form.locator('[name="name"]').fill("Lab kiểm thử " + width);
    await page.getByRole("button", { name: "Lưu hồ sơ & soạn CV" }).click();
    let card = page.locator(".project-card").first();
    await expect(card).toContainText("Bản nháp");
    await expect(card.locator(".cv-text")).toHaveValue("");
    await card.getByRole("button", { name: "Sửa hồ sơ" }).click();
    await form
      .locator('[name="contribution"]')
      .fill("Tôi viết báo cáo và kiểm tra log trong lab.");
    await form.locator('[name="teamSize"]').fill("3");
    await form.locator('[name="results"]').fill("Nhóm hoàn thành bản demo.");
    await form
      .locator('[name="artifacts"]')
      .fill("Báo cáo lab và ảnh kiểm thử");
    await form.locator('[name="evidence"]').fill("https://example.com/lab");
    await form.locator('[name="confirmed"]').check();
    await page.getByRole("button", { name: "Lưu hồ sơ & soạn CV" }).click();
    await expect(card).toContainText("Đã xác nhận");
    await expect(card.locator(".cv-text")).toContainText("Tôi đóng góp:");
    await expect(card.locator(".cv-text")).toContainText(
      "Kết quả dự án được xác nhận:",
    );
    await page.reload();
    card = page.locator(".project-card").first();
    await expect(card.locator(".cv-text")).toContainText("kiểm tra log");
    await card
      .locator(".cv-text")
      .fill("Lab kiểm thử: Tôi viết báo cáo và kiểm tra log trong lab.");
    await card
      .getByRole("button", { name: "Lưu bản CV tôi đã kiểm tra" })
      .click();
    await expect(page.locator("#toast")).toContainText("Đã lưu bản CV");
    await card.getByRole("button", { name: "Sao chép CV" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      "Lab kiểm thử: Tôi viết báo cáo và kiểm tra log trong lab.",
    );
    await card.getByRole("button", { name: "Sửa hồ sơ" }).click();
    await form.locator('[name="role"]').fill("Viết tài liệu");
    await expect(form.locator('[name="confirmed"]')).not.toBeChecked();
    await page.getByRole("button", { name: "Đóng biểu mẫu" }).click();
    await page.screenshot({
      path: `artifacts/projects-${width}.png`,
      fullPage: true,
    });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
    expect(errors).toEqual([]);
  });
test("API dự án chặn dữ liệu sai và không làm thay đổi số nguồn thị trường", async ({
  request,
}) => {
  const state = await (await request.get("/api/state")).json();
  expect(state.sources).toHaveLength(11);
  expect(state.resources).toHaveLength(5);
  expect(state.items).toHaveLength(0);
  expect(
    (
      await request.post("/api/projects", {
        headers: { Origin: "http://127.0.0.1:4321" },
        data: { confirmed: true },
      })
    ).status(),
  ).toBe(400);
  expect((await request.post("/api/projects", { data: {} })).status()).toBe(
    403,
  );
});
