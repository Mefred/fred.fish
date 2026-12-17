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

const errors = [];
const cdnRequests = [];
page.on("request", request => {
  if (new URL(request.url()).hostname === "esm.sh") cdnRequests.push(request.url());
});
await page.route("https://esm.sh/**", route => route.abort());
page.on("pageerror", error => errors.push(error.message));
await page.addInitScript(() => {
  localStorage.setItem("ccna-recall-lab-modules-5-6-preferences-v1", JSON.stringify({theme:"dark",colors:{accent:"#ff8800",page:"#23252a",paper:"#30343a"}}));
});
// Navigate to study page
await page.goto(new URL("/cisco/study/", baseUrl).href, { waitUntil: "load" });

assert.deepEqual(cdnRequests, [], "Study module must not import esm.sh");
assert.deepEqual(errors, [], "Study module must initialize without errors");
// Dismiss changelog dialog if open
const changelog = page.locator("#ra-changelog-dialog");
if (await changelog.isVisible()) {
  await page.getByRole("button", { name: "Close" }).click();
}

// The local SDK loads asynchronously before the study module applies preferences.
await page.waitForFunction(() => {
  const lab = document.querySelector("#recall-lab");
  return lab && getComputedStyle(lab).getPropertyValue("--ra-page").trim() === "#23252a";
}, undefined, { timeout: 15000 }).catch(error => { throw new Error("Study initialization failed: " + JSON.stringify({ errors, cdnRequests }), { cause: error }); });
assert.equal(await page.locator("#recall-lab").evaluate(el => getComputedStyle(el).getPropertyValue("--ra-page").trim()), "#23252a");
await page.locator("#ra-progress-open").click();
assert.ok(await page.locator("#ra-progress-dialog").isVisible());
await page.locator("#ra-progress-dialog [data-close]").click();
await page.locator("#ra-changelog-open").click();
assert.ok(await changelog.isVisible());
await changelog.locator("[data-close]").click();
// Start a quiz round
await page.getByRole("button", { name: "Start new round" }).click();
const prompt = await page.locator("#ra-prompt").innerText();
assert.ok(prompt, "the study round should display a question");

// Test toggle-expanded
await page.locator("#ra-toggle-expanded").click();
assert.equal(await page.locator("#ra-workspace").evaluate((study) => getComputedStyle(study).position), "fixed", "full quiz should fill the viewport");

assert.deepEqual(errors, [], 'study page must not throw runtime errors');
assert.equal(await page.evaluate(async () => typeof (await import("/vendor/supabase-2.89.0.js")).createClient), "function");
assert.deepEqual(cdnRequests, [], "Supabase must not request esm.sh");
// Verify results
await browser.close();
await server?.stop();
console.log("Browser test PASSED");
