import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 320, height: 568 }, hasTouch: true });
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("observatory.mode", "explorer");
    for (const prefix of ["", "explorer-"])
      localStorage.setItem("mystify-observatory:" + prefix + "intro-seen", "1");
  });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "How AquaVeda changed" }),
  ).toBeVisible();
});
test("Explorer opens every registry stop and resumes from Home", async ({
  page,
}) => {
  for (const [version, status] of ["archived", "dormant", "active"].entries()) {
    const stop = page.getByRole("button", {
      name: new RegExp("AquaVeda v" + version),
    });
    await expect(stop).toContainText(status);
    await stop.tap();
    await expect(
      page.getByRole("region", { name: "AquaVeda v" + version, exact: true }),
    ).toBeVisible();
    await page.goBack();
    await expect(
      page.getByRole("button", { name: /Continue this trail/ }),
    ).toContainText("v" + version);
    await expect(stop).toBeFocused();
  }
});
test("Discovery shares filters, restores a result and clears empty searches", async ({
  page,
}) => {
  await page.getByRole("button", { name: "React", exact: true }).tap();
  const index = page.getByRole("region", { name: "Project index" });
  await index.getByRole("button", { name: /Technologies/ }).click();
  const sheet = page.getByRole("dialog", { name: "Technologies" });
  await sheet.getByRole("button", { name: "Vite", exact: true }).click();
  await sheet.getByRole("button", { name: /Show results/ }).click();
  await expect(
    index.getByRole("button", { name: "Remove Vite" }),
  ).toBeVisible();
  const card = index.locator("[data-project-entry]").last();
  await card.evaluate((el) => el.scrollIntoView({ block: "center" }));
  const pos = await index.evaluate((el) => el.scrollTop);
  await card.tap();
  await expect(
    page.getByRole("button", { name: "Copy project link" }),
  ).toBeVisible();
  await page.goBack();
  await expect(card).toBeFocused();
  await expect.poll(() => index.evaluate((el) => el.scrollTop)).toBe(pos);
  await expect(
    index.getByRole("button", { name: "Remove React" }),
  ).toBeVisible();
  await index.getByRole("searchbox").fill("none-here-xxx");
  await expect(index.getByText(/No matching projects/)).toBeVisible();
  await index.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(
    index.getByRole("button", { name: "Technologies (0)" }),
  ).toBeVisible();
  await index.getByRole("button", { name: "Visual showcase" }).click();
  await expect(
    page.getByRole("region", { name: "Showcase view" }),
  ).toBeVisible();
});
test("Journey offers eight named chapters, step controls and session return", async ({
  page,
}) => {
  const launch = page.getByRole("button", { name: "Journey", exact: true });
  await launch.tap();
  const contents = page.getByRole("combobox", { name: "Chapter contents" });
  await expect(contents.locator("option")).toHaveCount(8);
  for (let i = 0; i < 8; i++) {
    await contents.selectOption(String(i));
    await expect(contents).toHaveValue(String(i));
  }
  await page.getByRole("button", { name: "Previous chapter" }).click();
  await expect(contents).toHaveValue("6");
  await page.getByRole("button", { name: "Next chapter" }).click();
  await expect(contents).toHaveValue("7");
  await page.getByRole("button", { name: "Close Journey" }).click();
  await expect(contents).toBeHidden();
  await launch.tap();
  await expect(contents).toHaveValue("7");
});

test("Home search hands off to Projects and Back cancels a draft filter in landscape", async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const home = page.getByRole("searchbox", { name: "Search projects" });
  await home.fill("AquaVeda");
  await home.press("Enter");
  const index = page.getByRole("region", { name: "Project index" });
  await expect(index.getByRole("searchbox")).toHaveValue("AquaVeda");
  await index.getByRole("button", { name: "Technologies (0)" }).click();
  const dialog = page.getByRole("dialog", { name: "Technologies" });
  await dialog.getByRole("button", { name: "React", exact: true }).click();
  await page.goBack();
  await expect(dialog).toBeHidden();
  await expect(
    index.getByRole("button", { name: "Technologies (0)" }),
  ).toBeVisible();
  await page.goBack();
  await expect(home).toHaveValue("AquaVeda");
});
