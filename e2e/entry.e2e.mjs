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
    const preview = page.getByRole("region", { name: mode, exact: true });
    await expect(preview).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "Applications" }),
    ).toBeHidden();
    const enter = preview.getByRole("button", { name: "Enter " + mode });
    await expect(enter).toBeInViewport({ ratio: 1 });
    await enter.click();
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

test("mobile gateway retains the desktop selector at 1024", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/?entry=compact");
  await page.getByRole("button", { name: /continue in normal view/i }).click();
  await expect(page.getByRole("radio", { name: /^recruiter/i })).toBeVisible();
});

test("resize, wait, compare and dismiss without saving or entering a mode", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 768 });
  await page.goto("/");
  await page.getByRole("button", { name: /continue in normal view/i }).click();
  await page.getByRole("radio", { name: /^recruiter/i }).waitFor();
  await page.setViewportSize({ width: 431, height: 788 });
  const card = page.getByRole("button", { name: /^Explorer /i });
  await expect(card).toBeVisible();
  await page.waitForTimeout(6500);
  await expect(card).toBeVisible();
  await card.click();
  const details = page.getByRole("region", { name: "Explorer", exact: true });
  await expect(details).toBeVisible();
  const before = await card.boundingBox();
  for (const mode of ["Engineer", "Recruiter", "Explorer"]) {
    const next = page.getByRole("button", {
      name: new RegExp("^" + mode + " ", "i"),
    });
    await next.click();
    await expect(next).toHaveAttribute("aria-expanded", "true");
    await expect(
      page.getByRole("region", { name: mode, exact: true }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /^Enter / })).toHaveCount(1);
    await expect(
      page.getByRole("button", { name: "Enter " + mode, exact: true }),
    ).toBeVisible();
    await expect(card).toBeInViewport({ ratio: 1 });
    expect((await card.boundingBox()).y).toBeCloseTo(before.y, 0);
  }
  await page.goBack();
  await expect(details).toBeHidden();
  await expect(card).toBeFocused();
  await card.click();
  await page.keyboard.press("Escape");
  await expect(card).toBeFocused();
  await card.click();
  await card.click();
  await expect(details).toBeHidden();
  await page.getByRole("button", { name: /^Engineer /i }).click();
  await page.getByRole("button", { name: "Close explanation" }).click();
  await expect(page.getByRole("button", { name: /^Engineer /i })).toBeFocused();
  expect(
    await page.evaluate(() => localStorage.getItem("observatory.mode")),
  ).toBeNull();
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(page.getByRole("radiogroup")).toBeVisible();
});
