import { test, expect } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

async function enter(page, mode) {
  await page.addInitScript((m) => {
    localStorage.setItem("observatory.analytics", "off");
    localStorage.setItem("observatory.mode", m);
    for (const prefix of ["", m + "-"])
      localStorage.setItem("mystify-observatory:" + prefix + "intro-seen", "1");
  }, mode);
  await page.goto("/");
  const apps = page.getByRole("navigation", { name: "Applications" });
  await expect(apps).toBeVisible();
  return (name) => apps.getByRole("button", { name, exact: true }).tap();
}

test("Explorer follows a version trail and returns to Discover", async ({
  page,
}) => {
  const launch = await enter(page, "explorer");
  await launch("Discover");
  await page
    .getByRole("group", { name: "Browse by" })
    .getByRole("button", { name: "Version history" })
    .tap();
  const cards = page.locator("[data-explorer-card]");
  await expect(cards).toHaveCount(3);
  expect(
    await cards.evaluateAll((nodes) =>
      nodes.map((el) => el.dataset.explorerCard),
    ),
  ).toEqual(["aquaveda-v0", "aquaveda-v1", "aquaveda-v2"]);
  await cards.nth(1).tap();
  await page.getByRole("button", { name: /open full project/i }).tap();
  await expect(
    page.getByRole("list", { name: "Version lineage" }),
  ).toBeVisible();
  await page.goBack();
  await expect(
    page.getByRole("button", { name: /open full project/i }),
  ).toBeVisible();
});

test("Engineer finds a pinned investigation source without Terminal", async ({
  page,
}) => {
  const launch = await enter(page, "engineer");
  await launch("Engine Room");
  await page.getByRole("button", { name: "By project" }).tap();
  await page
    .getByRole("navigation", { name: "Investigation views" })
    .getByRole("button", { name: "Evidence and limits" })
    .tap();
  const evidence = page.getByRole("region", { name: "Evidence and limits" });
  await expect(
    evidence.getByRole("heading", { name: "Limits and open questions" }),
  ).toBeVisible();
  await expect(evidence.locator('a[href*="/tree/"]').first()).toHaveAttribute(
    "href",
    /^https:\/\/github\.com\/.+\/tree\/[a-f0-9]{40}$/,
  );
});

test("compact Projects returns through browser Back and Forward", async ({
  page,
}) => {
  const launch = await enter(page, "engineer");
  await launch("Projects");
  await expect(
    page.getByRole("region", { name: "Project index" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: /CyberShield/i })
    .first()
    .tap();
  await expect(
    page.getByRole("region", { name: "CyberShield", exact: true }),
  ).toBeVisible();
  await page.goBack();
  await expect(
    page.getByRole("region", { name: "Project index" }),
  ).toBeVisible();
  await page.goForward();
  await expect(
    page.getByRole("region", { name: "CyberShield", exact: true }),
  ).toBeVisible();
});

test("compact project history survives a reload", async ({ page }) => {
  const launch = await enter(page, "engineer");
  await launch("Projects");
  await page
    .getByRole("button", { name: /CyberShield/i })
    .first()
    .tap();
  await expect(
    page.getByRole("region", { name: "CyberShield", exact: true }),
  ).toBeVisible();
  await page.reload();
  await page.goBack();
  await expect(
    page.getByRole("region", { name: "Project index" }),
  ).toBeVisible();
  await page.goForward();
  await expect(
    page.getByRole("region", { name: "CyberShield", exact: true }),
  ).toBeVisible();
});

test("closing a restored project does not reopen it on Back", async ({
  page,
}) => {
  const launch = await enter(page, "engineer");
  await launch("Projects");
  await page
    .getByRole("button", { name: /CyberShield/i })
    .first()
    .tap();
  await page.reload();
  await page.getByRole("button", { name: "Close Projects" }).tap();
  await expect(
    page.getByRole("region", { name: "CyberShield", exact: true }),
  ).toBeHidden();
  await page.goBack();
  await expect(
    page.getByRole("region", { name: "CyberShield", exact: true }),
  ).toBeHidden();
});

test("all projects consumes a restored detail entry", async ({ page }) => {
  const launch = await enter(page, "engineer");
  await launch("Projects");
  await page
    .getByRole("button", { name: /CyberShield/i })
    .first()
    .tap();
  await page.reload();
  await page.getByRole("button", { name: "← All projects" }).tap();
  await expect(
    page.getByRole("region", { name: "Project index" }),
  ).toBeVisible();
  await page.goBack();
  await expect(
    page.getByRole("region", { name: "CyberShield", exact: true }),
  ).toBeHidden();
});
