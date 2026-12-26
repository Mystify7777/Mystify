import { test, expect } from "@playwright/test";

test("switching to reduced motion during expansion reveals the whole layer", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    localStorage.setItem("observatory.analytics", "off");
    localStorage.setItem("observatory.mode", "engineer");
    localStorage.setItem("mystify-observatory:intro-seen", "1");
    localStorage.setItem("mystify-observatory:engineer-intro-seen", "1");
  });
  await page.goto("/");
  await page
    .getByRole("navigation", { name: "Applications" })
    .getByRole("button", { name: "Projects", exact: true })
    .click();
  await page.locator("button[data-project-entry]").first().click();
  const toggle = page.locator("[data-layer] button[aria-expanded]").first();
  await expect(toggle).toBeVisible();
  if ((await toggle.getAttribute("aria-expanded")) === "true")
    await toggle.click();
  const id = await toggle.getAttribute("aria-controls");
  const body = page.locator('[id="' + id + '"]');
  await expect(body).toBeHidden();
  await toggle.click();
  await expect(body).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(body).toHaveCSS("overflow", "visible");
  await expect(body).toHaveCSS("opacity", "1");
  await expect
    .poll(() =>
      body.evaluate(
        (e) => e.clientHeight >= e.scrollHeight - 1 && !e.style.height,
      ),
    )
    .toBe(true);
});
