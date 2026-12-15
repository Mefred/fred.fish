import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { preview } from "astro";
import { chromium } from "playwright";

const banks = [
  ["modules-1-4", "src/lib/recall-lab/questions-modules-1-4.json"],
  ["modules-5-6", "src/lib/recall-lab/questions.json"],
].flatMap(([group, file]) => JSON.parse(readFileSync(new URL("../" + file, import.meta.url), "utf8"))
  .map(q => ({
    key: `${group}:${q.id}`, group, topic: q.topic, prompt: q.prompt,
    options: q.options, ...(q.rows ? { rows: q.rows } : {}),
    ...(q.ordered ? { ordered: true } : {}),
    ...(q.exhibit ? { exhibit: q.exhibit } : {}),
    ...(q.image ? { image: q.image } : {}),
  })));

const sample = [
  banks.find(q => q.key === "modules-5-6:1"),
  banks.find(q => q.key === "modules-1-4:1"),
  banks.find(q => q.key === "modules-1-4:20"),
  banks.find(q => q.key === "modules-1-4:31"),
].filter(Boolean);
assert.equal(sample.length, 4, "expected four representative questions");
assert.ok(sample.every(q => !("correct" in q)), "ranked payloads must not contain answers");

const saved = {
  sessionId: "00000000-0000-4000-8000-000000000001",
  version: "test-version",
  category: "all",
  questions: sample,
  answers: {},
  position: 0,
  startedAtMs: Date.now() - 60000,
  submitted: false,
};

const server = await preview({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
const browser = await chromium.launch({ headless: true });
const results = [];
try {
  for (const viewport of [{ name: "desktop", width: 1440, height: 900 }, { name: "mobile", width: 390, height: 844 }]) {
    const context = await browser.newContext({ viewport, isMobile: viewport.name === "mobile", hasTouch: viewport.name === "mobile" });
    await context.addInitScript(({ saved }) => {
      localStorage.setItem("ccna-recall-lab-ranked-session-v1", JSON.stringify(saved));
      localStorage.setItem("ccna-recall-lab-seen-release", "2.3.0");
    }, { saved });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(new URL("/cisco/study/", `http://127.0.0.1:${server.port}`).href, { waitUntil: "load" });
    const pageStacks = await page.evaluate(() => window.__studioErrors || []);
    assert.deepEqual(errors, [], `${viewport.name}: page errors ${errors.join("; ")}\n${pageStacks.join("\n")}`);
    assert.equal(await page.locator("#mode").inputValue(), "ranked", "unfinished ranked attempt should resume");
    assert.equal(await page.locator("#ranked-info").getAttribute("hidden"), null, "ranked info should be present");
    assert.equal(await page.locator("#size").isDisabled(), true, "round size must be disabled in ranked mode");
    assert.equal(await page.locator("#pool").isDisabled(), true, "question pool must be disabled in ranked mode");
    assert.equal(await page.locator("#bookmark").isVisible(), false, "bookmarks must be disabled in ranked mode");
    assert.match(await page.locator("#position").innerText(), /Question 1 of 4/);

    // Single/multiple choice: select and advance.
    await page.locator("#answers button.answer").first().click();
    await page.getByRole("button", { name: /Save and next/ }).click();
    assert.match(await page.locator("#position").innerText(), /Question 2 of 4/);
    await page.locator("#answers button.answer").first().click();
    await page.locator("#answers button.answer").nth(1).click();
    await page.getByRole("button", { name: /Save and next/ }).click();

    // Ordered exhibit: two matching rows.
    assert.match(await page.locator("#position").innerText(), /Question 3 of 4/);
    assert.equal(await page.locator("#exhibit-img").getAttribute("src"), sample[2].image);
    for (let row = 0; row < sample[2].rows.length; row++) {
      await page.locator("#answers .match-option").nth(row).click();
      await page.locator("#answers .match-slot").nth(row).click();
    }
    await page.getByRole("button", { name: /Save and next/ }).click();

    // Matching rows.
    assert.match(await page.locator("#position").innerText(), /Question 4 of 4/);
    for (let row = 0; row < sample[3].rows.length; row++) {
      await page.locator("#answers .match-option").nth(row).click();
      await page.locator("#answers .match-slot").nth(row).click();
    }
    assert.deepEqual(errors, [], `${viewport.name}: page errors after answering ${errors.join("; ")}`);
    const savedAfter = await page.evaluate(() => JSON.parse(localStorage.getItem("ccna-recall-lab-ranked-session-v1")));
    assert.equal(Object.keys(savedAfter.answers).length, 4, "all answers should persist for retry/resume");
    assert.ok(Object.values(savedAfter.questions).every(q => !("correct" in q)), "persisted ranked questions must never include answers");
    results.push(`${viewport.name}: ranked renderer, all question types, persistence`);
    await context.close();
  }

    // Unauthenticated visitors can explore ranked setup but cannot start.
    const anonContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await anonContext.addInitScript(() => localStorage.setItem("ccna-recall-lab-seen-release", "2.3.0"));
    const anonPage = await anonContext.newPage();
    const anonErrors = [];
    anonPage.on("pageerror", error => anonErrors.push(error.message));
    await anonPage.goto(new URL("/cisco/study/", `http://127.0.0.1:${server.port}`).href, { waitUntil: "load" });
    await anonPage.locator("#mode").selectOption("ranked");
    const categories = await anonPage.locator("#ranked-category option").evaluateAll(options => options.map(option => option.value));
    assert.deepEqual(categories.slice(0, 3), ["all", "modules-1-4", "modules-5-6"]);
    assert.ok(categories.includes("module-3"), "module groups should be selectable");
    assert.equal(await anonPage.locator("#ranked-info").getAttribute("hidden"), null);
    await anonPage.getByRole("button", { name: "Start ranked exam" }).click();
    assert.match(await anonPage.locator("#ranked-auth-note").innerText(), /Sign in/);
    assert.deepEqual(anonErrors, [], `anonymous page errors ${anonErrors.join("; ")}`);
    results.push("anonymous: ranked setup, category groups, sign-in gate");
    await anonContext.close();

  console.log(JSON.stringify({ browser: "Chromium", viewports: ["1440x900 desktop", "390x844 mobile", "1440x900 anonymous"], rankedUi: results }, null, 2));
} finally {
  await browser.close();
  await server.stop();
}
