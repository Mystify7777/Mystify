import { test, expect } from "@playwright/test";
for (const source of ["terminal", "palette"]) {
  test("owner opens in the same tab from " + source, async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("observatory.analytics", "off");
      localStorage.setItem("observatory.mode", "engineer");
      for (const prefix of ["", "engineer-"])
        localStorage.setItem(
          "mystify-observatory:" + prefix + "intro-seen",
          "1",
        );
    });
    await page.goto("/");
    const terminal = page.getByRole("button", {
      name: "Terminal",
      exact: true,
    });
    await expect(terminal).toBeVisible();
    if (source === "terminal") await terminal.click();
    else await page.keyboard.press("Control+k");
    const field = page.getByRole(
      source === "terminal" ? "textbox" : "combobox",
    );
    await field.fill("owner");
    await field.press("Enter");
    await expect(page).toHaveURL(/\/owner$/);
    await expect(
      page.getByRole("heading", { name: "Owner dashboard" }),
    ).toBeVisible();
    await page.goBack();
    await expect(terminal).toBeVisible();
  });
}
