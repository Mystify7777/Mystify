import { test, expect } from "@playwright/test";

for (const mode of ["Recruiter", "Explorer", "Engineer"]) {
  test(`One-tap prototype · ${mode} persists after reload`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.addInitScript(() =>
      localStorage.setItem("observatory.analytics", "off"),
    );
    await page.goto("/?entry=compact");
    const lens = page.getByRole("button", {
      name: new RegExp("^" + mode + " ", "i"),
    });
    await expect(lens).toBeInViewport({ ratio: 1 });
    await lens.click();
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

test("compact opt-in retains the desktop prompt at 1024", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/?entry=compact");
  await expect(
    page.getByRole("button", { name: /continue in normal view/i }),
  ).toBeVisible();
});
