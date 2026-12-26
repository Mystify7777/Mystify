import { test, expect } from "@playwright/test";

for (const mode of ["Recruiter", "Explorer", "Engineer"]) {
  test(`Preview and confirm · ${mode} persists after reload`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.addInitScript(() =>
      localStorage.setItem("observatory.analytics", "off"),
    );
    await page.goto("/");
    const lens = page.getByRole("button", {
      name: new RegExp("^" + mode + " ", "i"),
    });
    await expect(lens).toBeInViewport({ ratio: 1 });
    await lens.click();
    const preview = page.getByRole("dialog", { name: mode });
    await expect(preview).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "Applications" }),
    ).toBeHidden();
    await preview.getByRole("button", { name: "Enter " + mode }).click();
    await expect(preview).toBeHidden();
    const active = page.getByRole("button", {
      name: new RegExp(mode + " mode. Switch perspective", "i"),
    });
    await expect(active).toBeVisible();
    // External links omit the entry trial parameter.
    await page.goto("/?project=cybershield");
    const close = page.getByRole("button", {
      name: "Close Projects",
      exact: true,
    });
    await expect(close).toBeVisible();
    await page.reload();
    await expect(close).toBeVisible();
    await close.click();
    await expect(close).toBeHidden();
    await expect(page).toHaveURL(/\?project=cybershield$/);
    await expect(active).toBeVisible();
    await expect(page.locator("[data-shell-surface]")).toBeVisible();
  });
}

test("mobile gateway retains the desktop prompt at 1024", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/?entry=compact");
  await expect(
    page.getByRole("button", { name: /continue in normal view/i }),
  ).toBeVisible();
});

test("resize, wait, compare and dismiss without saving or entering a mode", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 768 });
  await page.goto("/");
  await page
    .getByRole("button", { name: /continue in normal view/i })
    .waitFor();
  await page.setViewportSize({ width: 431, height: 788 });
  const card = page.getByRole("button", { name: /^Explorer /i });
  await expect(card).toBeVisible();
  await page.waitForTimeout(6500);
  await expect(card).toBeVisible();
  await card.click();
  const sheet = page.getByRole("dialog", { name: "Explorer" });
  await expect(sheet).toBeVisible();
  await page.goBack();
  await expect(sheet).toBeHidden();
  await expect(card).toBeFocused();
  await card.click();
  await page.keyboard.press("Escape");
  await expect(card).toBeFocused();
  await card.click();
  await page.mouse.click(20, 65);
  await expect(sheet).toBeHidden();
  await page.getByRole("button", { name: /^Engineer /i }).click();
  await page.getByRole("button", { name: "Close explanation" }).click();
  await expect(page.getByRole("button", { name: /^Engineer /i })).toBeFocused();
  expect(
    await page.evaluate(() => localStorage.getItem("observatory.mode")),
  ).toBeNull();
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(page.getByRole("radiogroup")).toBeVisible();
});
