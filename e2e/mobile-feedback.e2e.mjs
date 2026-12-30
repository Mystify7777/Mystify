import { resize } from "./resize.mjs";
import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
const button = (page, name) =>
  page.getByRole("button", { name, exact: typeof name === "string" });
async function start(page) {
  await page.addInitScript(() => {
    localStorage.setItem("observatory.mode", "recruiter");
    localStorage.setItem("observatory.analytics", "off");
    for (const prefix of ["", "recruiter-"])
      localStorage.setItem("mystify-observatory:" + prefix + "intro-seen", "1");
    Object.defineProperty(crypto, "randomUUID", { value: undefined });
  });
  await page.goto("/");
  await expect(button(page, "More")).toBeVisible();
}
test("gateway fills portrait and matches the full card stack in landscape", async ({
  page,
}) => {
  await page.goto("/");
  await button(page, /^Recruiter /i).click();
  const detail = page.locator("#entry-detail section");
  await expect(detail).toBeVisible();
  await expect(page.locator("[data-shell-surface] > div").first()).toHaveCSS(
    "opacity",
    "1",
  );
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [844, 390],
    [568, 320],
  ]) {
    await resize(page, { width, height });
    await expect
      .poll(async () =>
        page.evaluate(
          () => document.documentElement.scrollHeight - innerHeight,
        ),
      )
      .toBe(0);
    const box = await detail.boundingBox();
    if (width < height) expect(height - box.y - box.height).toBeCloseTo(12, 0);
    else {
      const cards = await page.locator(".entry-options").boundingBox();
      expect(box.y).toBeCloseTo(cards.y, 0);
      expect(box.height).toBeCloseTo(cards.height, 0);
    }
  }
});
test("mobile requests fullscreen only once and accepts exit", async ({
  page,
}) => {
  await page.addInitScript(() => {
    let element = null;
    window.requests = 0;
    Object.defineProperties(document, {
      fullscreenEnabled: { value: true },
      fullscreenElement: { get: () => element },
      exitFullscreen: {
        value: async () => {
          element = null;
          document.dispatchEvent(new Event("fullscreenchange"));
        },
      },
    });
    Element.prototype.requestFullscreen = async () => {
      window.requests++;
      element = document.documentElement;
      document.dispatchEvent(new Event("fullscreenchange"));
    };
  });
  await page.goto("/");
  await button(page, /^Recruiter /i).tap();
  await button(page, "Exit full screen").tap();
  await button(page, /^Engineer /i).tap();
  expect(await page.evaluate(() => window.requests)).toBe(1);
});
test("local HTTP fallback supports Search, More, mode switch and adjustable résumé", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await start(page);
  for (const name of [
    "Search",
    "More",
    /Recruiter mode. Switch perspective/i,
  ]) {
    await button(page, name).tap();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.goBack();
    await expect(page.getByRole("dialog")).toBeHidden();
  }
  await page.getByRole("link", { name: "Text résumé" }).tap();
  const content = page.locator('article[aria-label="Résumé content"]');
  await expect(content).toContainText(/Aryan/i);
  await button(page, "Increase text size").tap();
  await expect(content).toHaveCSS("font-size", "20px");
  await button(page, "Decrease text size").tap();
  await expect(content).toHaveCSS("font-size", "18px");
  await button(page, "Close").tap();
  expect(errors).toEqual([]);
});
for (const app of ["Profile", "Projects"])
  test(app + " immersive reader fills a phone", async ({ page }) => {
    await start(page);
    await button(page, app === "Profile" ? "Open profile" : "Projects").tap();
    await button(page, "Immersive").tap();
    const reader = page.locator("[data-immersive] [data-story]");
    await expect(reader).toBeVisible();
    await expect(page.locator("[data-compact-nav]")).toBeHidden();
    for (const [width, height] of [
      [390, 844],
      [844, 390],
    ]) {
      await resize(page, { width, height });
      await expect
        .poll(async () => {
          const b = await reader.boundingBox();
          return Math.round(b.y + b.height);
        })
        .toBe(height);
      await expect(
        page.getByRole("combobox", { name: "Chapter contents" }),
      ).toBeVisible();
    }
    await button(
      page,
      app === "Profile" ? "Back to profile" : "Exit immersive",
    ).tap();
    await expect(page.locator("[data-compact-nav]")).toBeVisible();
  });
test("contact follows a smaller keyboard viewport", async ({ page }) => {
  await start(page);
  await page
    .locator("[data-compact-nav]")
    .getByRole("button", { name: "Contact" })
    .tap();
  await page.evaluate(async () => {
    if (document.fullscreenElement) await document.exitFullscreen();
  });
  const input = page.locator("#contact-message");
  await input.focus();
  await page.evaluate(() => {
    Object.defineProperty(visualViewport, "height", {
      value: 360,
      configurable: true,
    });
    visualViewport.dispatchEvent(new Event("resize"));
  });
  await expect(page.locator("[data-compact-nav]")).toBeHidden();
  await expect
    .poll(async () => {
      const b = await input.boundingBox();
      return b.y + b.height;
    })
    .toBeLessThanOrEqual(360);
  await input.blur();
  await expect(page.locator("[data-compact-nav]")).toBeVisible();
});
