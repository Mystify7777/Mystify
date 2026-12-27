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
  return async (name) => {
    const direct = apps.getByRole("button", { name, exact: true });
    if (await direct.count()) return direct.tap();
    await apps.getByRole("button", { name: "More" }).tap();
    return page
      .getByRole("dialog", { name: "More" })
      .getByRole("button", { name, exact: true })
      .tap();
  };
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

test("compact navigation closes More with one Back and survives a desktop resize", async ({
  page,
}) => {
  const launch = await enter(page, "engineer");
  const nav = page.getByRole("navigation", { name: "Applications" });
  const tab = (name) => nav.getByRole("button", { name, exact: true });
  await expect(nav.getByRole("button")).toHaveText([
    "Home",
    "Projects",
    "Engine Room",
    "More",
  ]);
  await launch("Projects");
  await expect(tab("Projects")).toHaveAttribute("aria-current", "page");
  await tab("More").tap();
  await expect(page.getByRole("dialog", { name: "More" })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("dialog", { name: "More" })).toHaveCount(0);
  await expect(
    page.getByRole("region", { name: "Project index" }),
  ).toBeVisible();
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(page.locator("[data-compact-nav]")).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(tab("Projects")).toHaveAttribute("aria-current", "page");
  await page.goBack();
  await expect(tab("Home")).toHaveAttribute("aria-current", "page");
});

test("Search is a keyboard-accessible sheet through landscape and tablet widths", async ({
  page,
}) => {
  await enter(page, "engineer");
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 844, height: 390 },
    { width: 768, height: 1024 },
  ]) {
    await page.setViewportSize(viewport);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    const search = page.getByRole("button", { name: "Search", exact: true });
    await search.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Command Palette" });
    await expect(dialog).toHaveAttribute("data-layout", "sheet");
    await expect(
      dialog.getByRole("combobox", { name: "Search actions" }),
    ).toBeFocused();
    await expect(page.locator("main")).toHaveJSProperty("inert", true);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(search).toBeFocused();
    await search.click();
    await expect(dialog).toBeVisible();
    await page.goBack();
    await expect(dialog).toHaveCount(0);
    await expect(search).toBeFocused();
  }
  await page.setViewportSize({ width: 320, height: 568 });
  await page.locator("html").evaluate((element) => {
    element.style.fontSize = "32px";
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.locator("html").evaluate((element) => {
    element.style.fontSize = "";
  });
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(page.locator("[data-compact-header]")).toHaveCount(0);
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(
    page.getByRole("dialog", { name: "Command Palette" }),
  ).toHaveAttribute("data-layout", "dialog");
});

test("a shared project and perspective switch retain compact navigation", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("observatory.analytics", "off");
    localStorage.setItem("observatory.mode", "engineer");
    for (const prefix of ["", "engineer-"])
      localStorage.setItem("mystify-observatory:" + prefix + "intro-seen", "1");
  });
  await page.goto("/?project=cybershield");
  await expect(
    page.getByRole("region", { name: "CyberShield", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close Projects" }).click();
  const switcher = page.getByRole("button", {
    name: /engineer mode. Switch perspective/i,
  });
  await switcher.click();
  const dialog = page.getByRole("dialog", { name: "Switch perspective" });
  await expect(dialog).toBeVisible();
  await page.goBack();
  await expect(dialog).toHaveCount(0);
  await switcher.click();
  await dialog.getByRole("button", { name: "Explorer" }).click();
  await dialog.getByRole("button", { name: "Switch mode" }).click();
  await expect(
    page
      .getByRole("navigation", { name: "Applications" })
      .getByRole("button", { name: "Journey" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\?project=cybershield$/);
});

test("two compact mode changes leave Back free to exit from Home", async ({
  page,
}) => {
  await page.goto("/robots.txt");
  await enter(page, "engineer");
  const nav = page.getByRole("navigation", { name: "Applications" });
  for (const [mode, destination] of [
    ["Explorer", "Journey"],
    ["Engineer", "Engine Room"],
  ]) {
    await page
      .getByRole("button", { name: /mode. Switch perspective/i })
      .click();
    const dialog = page.getByRole("dialog", { name: "Switch perspective" });
    await dialog.getByRole("button", { name: mode, exact: true }).click();
    await dialog.getByRole("button", { name: "Switch mode" }).click();
    await expect(nav.getByRole("button", { name: destination })).toBeVisible();
    await expect(nav.getByRole("button")).toHaveCount(4);
    await expect(page.getByRole("dialog")).toHaveCount(0);
  }
  await page.goBack();
  await expect(page).toHaveURL(/\/robots\.txt$/);
});

test("compact privacy returns to the underlying screen without sharing activity", async ({
  page,
}) => {
  test.skip(
    process.env.INSIGHTS_ENABLED !== "true" ||
      !process.env.INSIGHTS_DATABASE_URL,
    "Requires an insights-enabled build",
  );
  const requests = [];
  await page.route("**/api/**", (route) => {
    requests.push(route.request().url());
    return route.abort();
  });
  await enter(page, "engineer");
  const more = page.getByRole("button", { name: "More", exact: true });
  await more.click();
  await page.getByRole("button", { name: "Feedback & privacy" }).click();
  const dialog = page.getByRole("dialog", { name: "Feedback & privacy" });
  await expect(dialog).toBeVisible();
  await expect(page.locator("main")).toHaveJSProperty("inert", true);
  await page.goBack();
  await expect(dialog).toHaveCount(0);
  await expect(more).toBeFocused();
  expect(requests.filter((url) => url.includes("/api/analytics"))).toEqual([]);
});
