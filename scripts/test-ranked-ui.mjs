import assert from "assert";
import { preview } from "astro";
import { chromium } from "playwright";

const server = await preview({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
const baseUrl = `http://127.0.0.1:${server.port}`;
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
const errors = [];
page.on("pageerror", error => errors.push(error.message));

await page.goto(new URL("/cisco/study/?quiz=modules-1-4", baseUrl).href, { waitUntil: "load" });
assert.ok(await page.locator("#recall-lab").isVisible(), "recall-lab should be visible");
assert.ok(await page.locator("#ra-mode").count() > 0, "ranked mode select should be present");
    assert.ok(await page.locator("#ra-prompt").count() > 0, "question prompt element should be present");

await browser.close();
console.log("test-ranked-ui: PASSED");
