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
    const submissions = [];
    await page.route("**/api/contact", (route) => {
      submissions.push(route.request().postDataJSON());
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
    const home = page.getByRole("region", { name: "Recruiter overview" });
    if (width < 1024) {
      await expect(
        home.getByRole("heading", { name: "Aryan Kumar" }),
      ).toBeInViewport({ ratio: 1 });
      await expect(home.getByText("Software Engineer")).toBeInViewport({
        ratio: 1,
      });
      const actions = [
        home.getByRole("link", { name: "Résumé PDF" }),
        home.getByRole("button", { name: "Contact" }),
      ];
      const cards = home.locator("[data-flagship]");
      await expect(cards).toHaveCount(4);
      expect(
        await cards.evaluateAll((els) => els.map((e) => e.dataset.flagship)),
      ).toEqual(["aquaveda-v2", "halotask", "cybershield", "stocksphere"]);
      if (width >= 390) actions.push(cards.first());
      for (const action of actions) {
        await expect(action).toBeInViewport({ ratio: 1 });
        expect(
          await action.evaluate((el) => {
            const r = el.getBoundingClientRect();
            return (
              r.height >= 44 &&
              el.contains(
                document.elementFromPoint(
                  r.left + r.width / 2,
                  r.top + r.height / 2,
                ),
              )
            );
          }),
        ).toBe(true);
      }
      await expect(
        home.getByRole("link", { name: "Text résumé" }),
      ).toHaveAttribute("href", "/resume.txt");
      await expect(home.locator('ol a[href^="https://"]')).toHaveCount(4);
    }
    await close.click();
    const reopen = button("Open quick access");
    await expect(reopen).toBeFocused();
    await page.reload();
    await expect(reopen).toBeVisible();
    if (width < 1024) {
      await expect(home.getByRole("button", { name: "Contact" })).toBeVisible();
      await expect(
        home.getByRole("link", { name: "Résumé PDF" }),
      ).toBeVisible();
    }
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
    await expect(page.locator("[data-desktop-icon]")).toHaveCount(
      width < 1024 ? 0 : 4,
    );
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
    if (width < 1024)
      await home.getByRole("button", { name: "Contact" }).click();
    else await button(/Start conversation/).click();
    await expect(page.locator("#contact-name")).toBeVisible();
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
    await expect(page.locator("#contact-message")).toHaveValue(
      "Synthetic local delivery check.",
    );
    await button(width < 1024 ? "Try again" : "Send message").click();
    await expect(page.getByText(/Message sent\./)).toBeVisible();
    expect(attempts).toBe(2);
    if (process.env.CONTACT_DELIVERY === "inbox") {
      expect(submissions[0].submissionId).toBeTruthy();
      expect(submissions[1].submissionId).toBe(submissions[0].submissionId);
    }
    expect(
      await page.evaluate(() =>
        JSON.stringify([localStorage, sessionStorage, history.state]),
      ),
    ).not.toContain("Synthetic local delivery check.");
    expect(errors).toEqual([]);
  });
}

test("compact recruiter keeps controls reachable at large text and restores defaults on reset", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addInitScript(() =>
    localStorage.setItem("observatory.analytics", "off"),
  );
  await page.goto("/");
  const button = (name) => page.getByRole("button", { name, exact: true });
  const enter = async () => {
    await button(/^Recruiter /i).click();
    await button("Enter Recruiter").click();
  };
  await enter();
  const home = page.getByRole("region", { name: "Recruiter overview" });
  await expect(home).toBeVisible();
  await page.locator("html").evaluate((el) => (el.style.fontSize = "32px"));
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    )
    .toBe(true);
  for (const control of await home.locator("a,button").all()) {
    await control.evaluate((el) =>
      el.scrollIntoView({ block: "center", behavior: "instant" }),
    );
    await control.click({ trial: true, timeout: 3000 });
  }
  await page.locator("html").evaluate((el) => (el.style.fontSize = ""));
  await button("Close quick access").click();
  await button("More").click();
  await button("Reset Observatory").click();
  await page
    .getByRole("dialog", { name: /Reset Observatory/ })
    .getByRole("button", { name: "Reset Observatory" })
    .click();
  await enter();
  await expect(home.locator("[data-flagship]")).toHaveCount(4);
});
