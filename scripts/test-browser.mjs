import assert from "assert";
import { createRequire } from "node:module";
import { preview } from "astro";
import { chromium } from "playwright";

const require = createRequire(import.meta.url);
const externalUrl = process.env.BROWSER_TEST_URL;
const server = await preview({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
const browser = await chromium.launch({ headless: true });

const baseUrl = externalUrl || `http://127.0.0.1:${server.port}`;
const page = await browser.newPage();

// Navigate to study page
await page.goto(new URL("/cisco/study/", baseUrl).href, { waitUntil: "load" });

// Dismiss changelog dialog if open
const changelog = page.locator("#ra-changelog-dialog");
if (await changelog.isVisible()) {
  await page.getByRole("button", { name: "Close" }).click();
}

// Start a quiz round
await page.getByRole("button", { name: "Start new round" }).click();
const prompt = await page.locator("#ra-prompt").innerText();
assert.ok(prompt, "the study round should display a question");

// Test toggle-expanded
await page.locator("#ra-toggle-expanded").click();
assert.equal(await page.locator("#ra-workspace").evaluate((study) => getComputedStyle(study).position), "fixed", "full quiz should fill the viewport");

// Verify results
await browser.close();
await server?.stop();
console.log("Browser test PASSED");
