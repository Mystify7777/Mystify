import { resize } from "./resize.mjs";
import { test, expect } from "@playwright/test";

test.use({ viewport: { width: 320, height: 568 }, hasTouch: true });
async function visit(page, mode, path) {
  await page.addInitScript((m) => {
    localStorage.setItem("observatory.analytics", "off");
    localStorage.setItem("observatory.mode", m);
    for (const prefix of ["", m + "-"])
      localStorage.setItem("mystify-observatory:" + prefix + "intro-seen", "1");
  }, mode);
  await page.goto(path);
}
for (const mode of ["engineer", "recruiter", "explorer"]) {
  test(
    mode + " shares the exact historical version without unrelated parameters",
    async ({ page }) => {
      await page.addInitScript(() =>
        Object.defineProperty(navigator, "clipboard", {
          value: { writeText: () => Promise.reject(new Error("denied")) },
        }),
      );
      await visit(page, mode, "/?project=aquaveda-v1&extra=private#section");
      const detail = page.getByRole("region", {
        name: "AquaVeda v1",
        exact: true,
      });
      await expect(detail).toBeVisible();
      await detail.getByRole("button", { name: "Copy project link" }).click();
      const url = new URL("/?project=aquaveda-v1", page.url()).href;
      await expect(detail.getByLabel("Copy this link")).toHaveValue(url);
      expect(
        await page.evaluate(() =>
          JSON.stringify(history.state.observatoryWindow),
        ),
      ).not.toContain("private");
      await page.goto(url);
      await expect(detail).toBeVisible();
      await page.reload();
      await expect(detail).toBeVisible();
      await resize(page, { width: 568, height: 320 });
      await expect(detail).toBeVisible();
      expect(
        await detail.evaluate((el) => el.scrollWidth <= el.clientWidth),
      ).toBe(true);
    },
  );
}
test("unknown shared IDs survive reload and lead to the catalog", async ({
  page,
}) => {
  await visit(page, "explorer", "/?project=unknown-private-text");
  const missing = page.getByRole("region", { name: "Project not found" });
  await expect(missing).toBeVisible();
  await page.reload();
  await expect(missing).toBeVisible();
  await expect(
    missing.getByRole("button", { name: "Copy project link" }),
  ).toHaveCount(0);
  await missing.getByRole("button", { name: /All projects/ }).click();
  await expect(
    page.getByRole("region", { name: "Project index" }),
  ).toBeVisible();
});
test("Back restores a scrolled catalog and its selected card", async ({
  page,
}) => {
  await visit(page, "engineer", "/");
  await page
    .getByRole("navigation", { name: "Applications" })
    .getByRole("button", { name: "Projects" })
    .click();
  const index = page.getByRole("region", { name: "Project index" });
  const card = index.locator("[data-project-entry]").last();
  await card.evaluate((el) => el.scrollIntoView({ block: "center" }));
  const pos = await index.evaluate((el) => el.scrollTop);
  expect(pos).toBeGreaterThan(0);
  await card.tap();
  await expect(
    page.getByRole("button", { name: "Copy project link" }),
  ).toBeVisible();
  await page.goBack();
  await expect(card).toBeFocused();
  await expect.poll(() => index.evaluate((el) => el.scrollTop)).toBe(pos);
});
test("opted-in activity records one detail visit across a compact resize", async ({
  page,
}) => {
  test.skip(
    process.env.INSIGHTS_ENABLED !== "true" ||
      !process.env.INSIGHTS_DATABASE_URL,
    "Requires insights UI",
  );
  const events = [];
  await page.route("**/api/analytics", (route) => {
    const { surface, projectId } = route.request().postDataJSON();
    events.push({ surface, projectId });
    return route.fulfill({ status: 204 });
  });
  await visit(page, "engineer", "/");
  const more = page.getByRole("button", { name: "More", exact: true });
  await more.click();
  await page.getByRole("button", { name: "Feedback & privacy" }).click();
  await page.getByRole("checkbox", { name: "Share usage statistics" }).check();
  await page.goBack();
  await expect(more).toBeFocused();
  await page
    .getByRole("navigation", { name: "Applications" })
    .getByRole("button", { name: "Projects" })
    .click();
  await page
    .getByRole("button", { name: /CyberShield/ })
    .first()
    .click();
  await expect(
    page.getByRole("region", { name: "CyberShield", exact: true }),
  ).toBeVisible();
  await resize(page, { width: 768, height: 640 });
  await page.getByRole("button", { name: /All projects/ }).click();
  await expect(
    page.getByRole("region", { name: "Project index" }),
  ).toBeVisible();
  await expect
    .poll(() => events.filter((e) => e.surface === "project-detail"))
    .toEqual([{ surface: "project-detail", projectId: "cybershield" }]);
});

test("a filtered version reopens from the clipboard and keeps its place on return", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await visit(page, "engineer", "/");
  await page
    .getByRole("navigation", { name: "Applications" })
    .getByRole("button", { name: "Projects" })
    .click();
  const filter = page.getByRole("searchbox", { name: "Filter projects" });
  await filter.fill("no such project");
  await expect(page.getByText(/No matching projects/)).toBeVisible();
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await filter.fill("AquaVeda v1");
  const card = page.locator('[data-project-entry="aquaveda-v1"]');
  await card.click();
  await page.getByRole("button", { name: "Copy project link" }).click();
  await expect(page.getByText("Link copied")).toBeVisible();
  const url = await page.evaluate(() => navigator.clipboard.readText());
  expect(url).toBe(new URL("/?project=aquaveda-v1", page.url()).href);
  await page.getByText(/Interface screenshots/).click();
  await page.getByRole("button", { name: "Zoom in", exact: true }).click();
  const zoom = page.getByRole("region", { name: "Enlarged screenshot" });
  await expect(zoom).toBeVisible();
  expect(
    await zoom.evaluate(
      (el) =>
        el.scrollWidth > el.clientWidth && el.scrollHeight === el.clientHeight,
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "Fit to width" }).click();
  await page.goBack();
  await expect(filter).toHaveValue("AquaVeda v1");
  await expect(card).toBeFocused();
  await page.goto(url);
  await expect(
    page.getByRole("region", { name: "AquaVeda v1", exact: true }),
  ).toBeVisible();
});
test("touch opens verified deployments externally and preserves the reader", async ({
  page,
  context,
}) => {
  await context.route("https://cyber-shield-eight.vercel.app/**", (route) =>
    route.fulfill({ body: "Project site" }),
  );
  await visit(page, "engineer", "/?project=cybershield");
  const popup = page.waitForEvent("popup");
  await page
    .getByRole("button", { name: "Open project", exact: true })
    .first()
    .click();
  const site = await popup;
  await expect(site).toHaveURL("https://cyber-shield-eight.vercel.app/");
  await site.close();
  await expect(
    page.getByRole("region", { name: "CyberShield", exact: true }),
  ).toBeVisible();
});
test.describe("compact layout with a mouse", () => {
  test.use({ hasTouch: false });
  test("blocked embeds keep a working external exit on short screens", async ({
    page,
  }) => {
    await resize(page, { width: 568, height: 320 });
    await page.route("**/api/embed-check**", (route) =>
      route.fulfill({
        json: { embeddable: false, reason: "X-Frame-Options: DENY" },
      }),
    );
    await visit(page, "engineer", "/?project=cybershield");
    await page
      .getByRole("button", { name: "Open project", exact: true })
      .first()
      .click();
    const blocked = page.locator("[data-embed-blocked]");
    await expect(blocked).toBeVisible();
    const link = blocked.getByRole("link", { name: /Open in new tab/ });
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("href", /^https:\/\//);
    await link.scrollIntoViewIfNeeded();
    await expect(link).toBeInViewport();
    await page.goBack();
    await expect(
      page.getByRole("region", { name: "CyberShield", exact: true }),
    ).toBeVisible();
  });
});
