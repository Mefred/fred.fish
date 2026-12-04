import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { preview } from "astro";
import { chromium } from "playwright";

const require = createRequire(import.meta.url);
const externalUrl = process.env.BROWSER_TEST_URL;
const corePages = [
  "/",
  "/cisco/",
  "/ccna-recall-lab-modules-5-6.html",
  "/cisco/reference/",
];
const collectHtml = (directory) => readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
  const path = join(directory, entry.name);
  if (entry.isDirectory()) return collectHtml(path);
  if (!entry.isFile() || !entry.name.endsWith(".html")) return [];
  const rel = relative("dist", path).split(sep).join("/");
  return [rel.endsWith("/index.html") ? `/${rel.slice(0, -10)}` : rel === "index.html" ? "/" : `/${rel}`];
});
const pages = [...new Set([...corePages, ...collectHtml("dist")])].sort();
let server;
let browser;
const axeViolations = [];

try {
  if (!externalUrl) {
    server = await preview({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
  }
  const baseUrl = externalUrl || `http://127.0.0.1:${server.port}`;

  browser = await chromium.launch({ headless: true });
  for (const viewport of [
    { name: "desktop", width: 1440, height: 900 },
    { name: "mobile", width: 390, height: 844 },
  ]) {
    const context = await browser.newContext({ viewport, deviceScaleFactor: viewport.name === "mobile" ? 2 : 1, isMobile: viewport.name === "mobile", hasTouch: viewport.name === "mobile" });
    const page = await context.newPage();
    const pageErrors = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    for (const route of pages) {
      const response = await page.goto(new URL(route, baseUrl).href, { waitUntil: "load" });
      assert.ok(response?.ok(), `${viewport.name}: ${route} returned ${response?.status()}`);
      assert.equal(pageErrors.length, 0, `${viewport.name}: ${route} raised page errors: ${pageErrors.join("; ")}`);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      assert.equal(overflow, false, `${viewport.name}: ${route} has horizontal overflow`);

      await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
      const audit = await page.evaluate(async () => window.axe.run(document, {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"] },
      }));
      for (const violation of audit.violations) {
        axeViolations.push({
          viewport: viewport.name,
          route,
          id: violation.id,
          impact: violation.impact,
          description: violation.help,
          nodes: violation.nodes.length,
          examples: violation.nodes.slice(0, 3).map((node) => node.target.join(" ")),
        });
      }
    }

    await page.goto(new URL("/cisco/", baseUrl).href);
    await page.getByRole("link", { name: "Launch study lab" }).click();
    const roundSettings = page.locator("#settings");
    if (await roundSettings.getAttribute("open") === null) await roundSettings.locator("summary").click();
    await page.locator("#mode").selectOption("recall");
    await page.getByRole("button", { name: "Start new round" }).click();
    const prompt = await page.locator("#prompt").innerText();
    assert.ok(prompt, "the study round should display a question");
    await page.getByRole("button", { name: "Reveal answer" }).click();
    assert.ok(await page.locator("#feedback").isVisible(), "revealing an answer should show feedback");
    await page.locator("#rate-3").click();
    await page.reload();
    assert.equal(await page.locator("#seen").innerText(), "1 / 55", "study progress should persist after reload");

    assert.equal(pageErrors.length, 0, `${viewport.name} browser errors: ${pageErrors.join("; ")}`);
    await context.close();
  }

  console.log(JSON.stringify({
    browser: "Chromium",
    viewports: ["1440x900 desktop", "390x844 mobile"],
    routesTested: pages.length,
    routes: pages,
    studyInteraction: "launch the lab, reveal and rate an answer, and verify saved progress",
    axeViolations,
  }, null, 2));
  assert.equal(axeViolations.length, 0, `Accessibility violations: ${JSON.stringify(axeViolations)}`);
} finally {
  await browser?.close();
  await server?.stop();
}
