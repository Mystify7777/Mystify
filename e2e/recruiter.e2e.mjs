import { test, expect } from "@playwright/test";

for (const [width, height] of [
  [320, 568],
  [390, 844],
  [1366, 768],
]) {
  test(`Recruiter first visit at ${width}×${height}`, async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (
        m.type() === "error" &&
        /hydrat|react error #41[8-9]|react error #42[0-5]/i.test(m.text())
      )
        errors.push(m.text());
    });
    await page.setViewportSize({ width, height });
    await page.addInitScript(() =>
      localStorage.setItem("observatory.analytics", "off"),
    );
    let attempts = 0;
    await page.route("**/api/contact", (route) => {
      attempts++;
      return route.fulfill({ status: attempts === 1 ? 502 : 200, json: {} });
    });
    const button = (name) => page.getByRole("button", { name, exact: true });
    await page.goto("/");
    if (width >= 1024)
      await page
        .getByRole("button", { name: /continue in normal view/i })
        .click();
    if (width < 1024) {
      await button(/^Recruiter /i).click();
      await button("Enter Recruiter").click();
    } else {
      await page.getByRole("radio", { name: /^recruiter/i }).click();
      await page.getByRole("button", { name: /enter recruiter/i }).click();
    }
    const close = button(/^Close quick access$|Dismiss quick access/);
    if (width >= 1024) {
      const cards = page.locator("[data-flagship]");
      await expect(cards).toHaveCount(4);
      for (const [w, h] of [
        [1536, 700],
        [1366, 650],
      ]) {
        await page.setViewportSize({ width: w, height: h });
        await expect
          .poll(() =>
            page.locator("[data-shell-surface]").evaluate((surface) => {
              const panel = surface.parentElement;
              return panel.scrollHeight - panel.clientHeight;
            }),
          )
          .toBe(0);
      }
      await page.setViewportSize({ width, height });
    }
    await close.click();
    const reopen = button("Open quick access");
    await expect(reopen).toBeFocused();
    await page.reload();
    await expect(reopen).toBeVisible();
    if (width < 1024)
      await page
        .getByRole("navigation", { name: "Applications" })
        .getByRole("button", { name: "More" })
        .click();
    const controls =
      width < 1024
        ? page.locator('[role="dialog"] a')
        : page.locator(
            'nav[aria-label="Portfolio"] a, nav[aria-label="Portfolio"] button,[data-desktop-icon]',
          );
    await expect(page.locator("[data-desktop-icon]")).toHaveCount(4);
    await expect(
      page.getByRole("link", { name: "Instagram", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "GitHub", exact: true }),
    ).toBeVisible();
    for (const control of await controls.all()) {
      await control.evaluate((el) =>
        el.scrollIntoView({ block: "center", behavior: "instant" }),
      );
      await control.click({ trial: true });
      const hits = await control.evaluate((el) => {
        const rect = el.getBoundingClientRect();
        return [0.1, 0.5, 0.9].every((part) =>
          el.contains(
            document.elementFromPoint(
              rect.left + rect.width * part,
              rect.top + rect.height / 2,
            ),
          ),
        );
      });
      expect(
        hits,
        (await control.getAttribute("aria-label")) ||
          (await control.innerText()),
      ).toBe(true);
    }
    if (width < 1024) {
      await button("Close More").click();
      await expect(page.getByRole("dialog", { name: "More" })).toHaveCount(0);
    }
    await reopen.click();
    const pdf = page.locator('a[download][href="/resume.pdf"]').first();
    const download = page.waitForEvent("download");
    await pdf.click();
    const file = await download;
    expect(await file.failure()).toBeNull();
    const stream = await file.createReadStream();
    const bytes = [];
    for await (const chunk of stream) bytes.push(chunk);
    expect(Buffer.concat(bytes).subarray(0, 5).toString()).toBe("%PDF-");
    const featured = page.locator("[data-flagship]").first();
    const title = (await featured.getAttribute("aria-label")).replace(
      "View Project: ",
      "",
    );
    await featured.click();
    await expect(
      page.getByRole("heading", { name: title, exact: true }).first(),
    ).toBeVisible();
    await expect(
      page
        .getByText("Proof", { exact: true })
        .first()
        .locator("..")
        .getByRole("link")
        .first(),
    ).toHaveAttribute("href", /^https:\/\//);
    await button("Close Projects").click();
    await button(/Start conversation/).click();
    await button("Hide form").click();
    await button("Start Conversation").click();
    await page.locator("#contact-name").fill("Smoke Test");
    await page.locator("#contact-email").fill("qa@example.invalid");
    await page
      .locator("#contact-message")
      .fill("Synthetic local delivery check.");
    await button("Send message").click();
    await expect(
      page.getByRole("alert").filter({ hasText: "try again" }),
    ).toBeVisible();
    await button("Send message").click();
    await expect(page.getByText(/Message sent\./)).toBeVisible();
    expect(attempts).toBe(2);
    expect(errors).toEqual([]);
  });
}
