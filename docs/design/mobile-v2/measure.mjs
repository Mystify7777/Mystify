import { chromium } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
const base = new URL(process.argv[2]);
if (base.username || base.password || base.search || base.hash)
  throw Error("Pass a plain origin without credentials or parameters");
if (
  base.protocol !== "https:" &&
  !["localhost", "127.0.0.1"].includes(base.hostname)
)
  throw Error("Use a local build or HTTPS");
(async () => {
  const b = await chromium.launch({ channel: process.env.CHROME_CHANNEL });
  try {
    for (const mode of ["gateway", "recruiter", "explorer", "engineer"]) {
      for (let i = 0; i < 5; i++) {
        const context = await b.newContext({
          viewport: { width: 390, height: 844 },
          reducedMotion: "reduce",
          hasTouch: true,
          isMobile: true,
          extraHTTPHeaders: { DNT: "1" },
        });
        let p = await context.newPage();
        p.setDefaultTimeout(16000);
        await p.addInitScript((m) => {
          localStorage.setItem("observatory.analytics", "off");
          for (const key of ["", "recruiter-", "explorer-", "engineer-"])
            localStorage.setItem(
              "mystify-observatory:" + key + "intro-seen",
              "1",
            );
          if (m != "gateway") localStorage.setItem("observatory.mode", m);
          window.stats = { lcp: 0, cls: 0 };
          new PerformanceObserver((l) => {
            for (const e of l.getEntries()) window.stats.lcp = e.startTime;
          }).observe({ type: "largest-contentful-paint", buffered: true });
          new PerformanceObserver((l) => {
            for (const e of l.getEntries())
              if (!e.hadRecentInput) window.stats.cls += e.value;
          }).observe({ type: "layout-shift", buffered: true });
        }, mode);
        const c = await context.newCDPSession(p);
        await c.send("Network.enable");
        await c.send("Network.setCacheDisabled", { cacheDisabled: true });
        await c.send("Network.emulateNetworkConditions", {
          offline: false,
          latency: 100,
          downloadThroughput: 200000,
          uploadThroughput: 90000,
        });
        await c.send("Emulation.setCPUThrottlingRate", { rate: 4 });
        await p.goto(base.href, {
          timeout: 60000,
          waitUntil: "domcontentloaded",
        });
        await p
          .locator(
            mode === "gateway"
              ? "[role=radiogroup]"
              : "[aria-label=Applications]",
          )
          .first()
          .waitFor({ timeout: 35000 });
        await p.waitForTimeout(1800);
        let v = await p.evaluate(() => ({
          ...window.stats,
          kib: Math.round(
            performance
              .getEntriesByType("resource")
              .reduce((s, r) => s + r.transferSize, 0) / 1024,
          ),
          overflow: document.documentElement.scrollWidth - innerWidth,
        }));
        await c.send("Emulation.setCPUThrottlingRate", { rate: 1 });
        if (!i) {
          v.axe = (
            await new AxeBuilder({ page: p })
              .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
              .analyze()
          ).violations.map((r) => [r.id, r.nodes.length, r.nodes[0].target[0]]);
        }

        console.log(JSON.stringify({ mode, i, browser: b.version(), ...v }));
        await context.close();
      }
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e.message.slice(0, 220));
  process.exitCode = 1;
});
