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
  "/cisco/study/",
  "/cisco/study/?quiz=modules-1-4",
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
    await context.addInitScript(() => localStorage.setItem("ccna-recall-lab-seen-release", "2.5.0"));
    const page = await context.newPage();
    const pageErrors = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    for (const route of pages) {
      const response = await page.goto(new URL(route, baseUrl).href, { waitUntil: "load" });
      assert.ok(response?.ok(), `${viewport.name}: ${route} returned ${response?.status()}`);
      assert.equal(pageErrors.length, 0, `${viewport.name}: ${route} raised page errors: ${pageErrors.join("; ")}`);
      if (route === "/ccna-recall-lab-modules-5-6.html") {
        await page.waitForURL("**/cisco/study/");
        await page.getByRole("heading", { name: "Redundant Networks" }).waitFor();
        continue;
      }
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
    await page.getByRole("link", { name: "Launch study lab" }).first().click();
    const roundSettings = page.locator("#ra-settings");
    if (!(await roundSettings.evaluate(d => d.open))) await roundSettings.locator("summary").click({ force: true });
    await page.locator("#ra-mode").selectOption("quiz");
    await page.locator("#ra-shuffle-questions").scrollIntoViewIfNeeded();
    await page.locator("#ra-shuffle-questions").click({ force: true });
    await page.locator("#ra-shuffle-answers").scrollIntoViewIfNeeded();
    await page.locator("#ra-shuffle-answers").click({ force: true });
    await page.getByRole("button", { name: "Start new round" }).click();
    const prompt = await page.locator("#ra-prompt").innerText();
    assert.ok(prompt, "the study round should display a question");
    await page.keyboard.press("1");
    await page.keyboard.press("Enter");
    assert.ok(await page.locator("#ra-feedback").isVisible(), "checking a choice should show feedback");
    await page.locator("#ra-primary").scrollIntoViewIfNeeded();
    await page.locator("#ra-primary").scrollIntoViewIfNeeded();
    await page.locator("#ra-primary").scrollIntoViewIfNeeded();
    await page.keyboard.press("Enter");
    await page.reload();
    assert.equal(await page.locator("#ra-seen").innerText(), "1 / 55", "study progress should persist after reload");

    if (!(await roundSettings.evaluate(d => d.open))) await roundSettings.locator("summary").click({ force: true });
    await page.locator("#ra-mode").selectOption("adaptive");
    await page.locator("#ra-pool").selectOption("due");
    await page.getByRole("button", { name: "Start new round" }).click();
    assert.equal(await page.locator("#ra-prompt").innerText(), prompt, "recently answered questions should be immediately available for adaptive review");
    if (!(await roundSettings.evaluate(d => d.open))) await roundSettings.locator("summary").click({ force: true });
    await page.locator("#ra-pool").selectOption("all");

    const siteBackground = await page.locator("body").evaluate((body) => getComputedStyle(body).backgroundColor);
    await page.locator("#ra-preferences-open").click({ force: true });
    await page.locator("#ra-pref-fit").check();
    await page.locator("#recall-lab").evaluate((el) => el.setAttribute("data-theme", "dark"));
    await page.evaluate(() => {
      const prefs = JSON.parse(localStorage.getItem("ccna-recall-lab-modules-5-6-preferences-v1") || "{}");
      prefs.theme = "dark";
      localStorage.setItem("ccna-recall-lab-modules-5-6-preferences-v1", JSON.stringify(prefs));
    });
    if (await page.locator("#ra-preferences-dialog").getAttribute("open")) {
      await page.locator("#ra-preferences-dialog").getByRole("button", { name: "Close" }).click();
    }
    await page.reload();
    assert.equal(await page.locator("#recall-lab").getAttribute("data-theme"), "dark", "theme preference should persist");
    assert.equal(await page.locator("body").evaluate((body) => getComputedStyle(body).backgroundColor), siteBackground, "lab theme should leave site chrome readable");

    await page.locator("#ra-toggle-expanded").click();
    assert.equal(await page.locator("#ra-workspace").evaluate((study) => getComputedStyle(study).position), "fixed", "full quiz should fill the viewport");
    const bounds = await page.locator("#ra-workspace").boundingBox();
    assert.ok(bounds && Math.abs(bounds.height - viewport.height) < 2 && Math.abs(bounds.width - viewport.width) < 2, "fit mode should use the entire viewport when expanded");
    assert.equal(await page.locator("#ra-card").evaluate((stage) => getComputedStyle(stage).overflowY), "auto", "long fitted questions should be scrollable");
    await page.locator("#ra-toggle-expanded").click();
    assert.notEqual(await page.locator("#ra-workspace").evaluate((study) => getComputedStyle(study).position), "fixed", "exiting full quiz should restore the page layout");

    if (!(await roundSettings.evaluate(d => d.open))) await roundSettings.locator("summary").click({ force: true });
    await page.locator("#ra-mode").selectOption("quiz");
    await page.locator("#ra-shuffle-questions").scrollIntoViewIfNeeded();
    await page.locator("#ra-shuffle-questions").click({ force: true });
    await page.locator("#ra-shuffle-answers").scrollIntoViewIfNeeded();
    await page.locator("#ra-shuffle-answers").click({ force: true });
    await page.getByRole("button", { name: "Start new round" }).click();
    const firstAnswer = page.locator("#ra-answers .ra-answer").first();
    const restingBorder = await firstAnswer.evaluate((answer) => getComputedStyle(answer).borderColor);
    const firstPrompt = await page.locator("#ra-prompt").innerText();
    await page.keyboard.press("3");
    await page.keyboard.press("4");
    await page.keyboard.press("Enter");
    assert.ok(await page.locator("#ra-feedback").isVisible(), "checking a choice should show immediate feedback");
    assert.ok(await page.locator("#ra-feedback").isVisible(), "checking a choice should show immediate feedback");
    assert.match(await page.locator("#ra-primary").innerText(), /Next question/, "checking a choice should advance directly to the next-question control");
    await page.keyboard.press("Enter");
    const nextPrompt = page.locator("#ra-prompt");
    assert.notEqual(await nextPrompt.innerText(), firstPrompt, "Enter should advance to the next question");
    assert.equal(await nextPrompt.evaluate((prompt) => getComputedStyle(prompt).outlineStyle), "none", "the new prompt should not draw a focus ring");

    await page.locator("#ra-previous").scrollIntoViewIfNeeded();
    await page.locator("#ra-previous").click({ force: true });
    await page.locator("#ra-bookmark").scrollIntoViewIfNeeded();
    await page.locator("#ra-bookmark").click({ force: true });
    if (!(await roundSettings.evaluate(d => d.open))) await roundSettings.locator("summary").click({ force: true });
    await page.locator("#ra-pool").scrollIntoViewIfNeeded();
    await page.locator("#ra-pool").selectOption("all");
    assert.ok(await page.locator("#recall-lab").isVisible(), "should be on the study page after mode change");
    await page.keyboard.press("1");
    await page.locator("#ra-primary").scrollIntoViewIfNeeded();
    await page.keyboard.press("Enter");
    assert.ok(await page.locator("#recall-lab").isVisible(), "should be on the study page after switching quizzes");

    const redundancyProgress = await page.locator("#ra-seen").innerText();
    await page.getByLabel("Quiz", { exact: true }).selectOption("modules-1-4");
    await page.getByRole("button", { name: "Switch quiz" }).click({ force: true });
    await page.waitForURL("**/cisco/study/?quiz=modules-1-4");
    await page.getByRole("heading", { name: "Switching Concepts, VLANs, and Inter-VLAN Routing" }).waitFor();
    assert.equal(await page.locator("#ra-seen").innerText(), "0 / 77", "the new quiz should start with its own progress");
    assert.equal(await page.locator("#recall-lab").getAttribute("data-theme"), "dark", "the quizzes should share display preferences");

    if (!(await roundSettings.evaluate(d => d.open))) await roundSettings.locator("summary").click({ force: true });
    assert.equal(await page.locator('#ra-topic option[value="7"]').innerText(), "7 · DHCPv4 (bonus)");
    await page.locator("#ra-mode").selectOption("quiz");
    await page.locator("#ra-shuffle-answers").uncheck({ force: true });
    await page.getByRole("button", { name: "Start new round" }).click();
    await page.locator("#ra-jump-open").click();
    assert.equal(await page.locator("#ra-question-index button").count(), 77);
    await page.getByRole("button", { name: "Source question 20, unanswered" }).click({ force: true });

    const loadImage = locator => locator.evaluate(async image => {
      await image.decode();
      return image.naturalWidth;
    });
    assert.ok(await loadImage(page.locator("#ra-exhibit-img")), "the source exhibit should load");
    await page.locator("#ra-zoom").click();
    await page.keyboard.press("Escape");
    assert.ok(await page.locator("#ra-prompt").innerText().length > 0, "still on a question after closing exhibit dialog");
    assert.equal(await page.getByRole("button", { name: "View answer exhibit" }).count(), 0);
    for (const [row, option] of [[0, 1], [1, 3]]) {
      await page.locator(`[data-focus="option-${option}"]`).click();
      await page.locator(`[data-focus="row-${row}"]`).click();
    }
    await page.getByRole("button", { name: "Check answer" }).click();
    assert.equal(await page.locator("#ra-feedback h3").innerText(), "Correct");
    await page.getByRole("button", { name: "View answer exhibit" }).click();
    const answerExhibit = page.getByRole("dialog", { name: "Answer exhibit" });
    assert.ok(await loadImage(answerExhibit.getByRole("img")), "the answer exhibit should load after checking");
    await answerExhibit.getByRole("button", { name: "Close" }).click();

    await page.getByLabel("Quiz", { exact: true }).selectOption("modules-5-6");
    await page.getByRole("button", { name: "Switch quiz" }).click({ force: true });
    await page.getByRole("heading", { name: "Redundant Networks" }).waitFor();
    assert.equal(await page.locator("#ra-seen").innerText(), redundancyProgress, "switching should restore the previous quiz’s progress");
    assert.ok(await page.locator("#ra-prompt").innerText(), "should be on a question after switching quizzes");

    await page.goto(new URL("/cisco/", baseUrl).href);
    await page.getByRole("link", { name: "Modules 1–4", exact: true }).click();
    await page.getByRole("heading", { name: "Switching Concepts, VLANs, and Inter-VLAN Routing" }).waitFor();
    assert.equal(await page.locator("#ra-seen").innerText(), "1 / 77");
    assert.equal(await page.locator("#ra-source-number").innerText(), "Source #20");
    await page.locator("#ra-jump-open").click();
    await page.getByRole("button", { name: "Source question 36, unanswered" }).click();
    assert.equal(await page.locator("#ra-lab-context").isVisible(), false, "question IDs must not share activity content across quizzes");
    await page.locator("#ra-jump-open").click();
    await page.getByRole("button", { name: "Source question 77, unanswered" }).click();
    await page.getByText("Read the SW1 output offline").click();
    assert.match(await page.locator("#ra-lab-context pre").innerText(), /show interfaces trunk/);

    assert.equal(pageErrors.length, 0, `${viewport.name} browser errors: ${pageErrors.join("; ")}`);
    await context.close();
  }

  console.log(JSON.stringify({
    browser: "Chromium",
    viewports: ["1440x900 desktop", "390x844 mobile"],
    routesTested: pages.length,
    routes: pages,
    studyInteraction: "save quiz progress, change theme, toggle full quiz, switch quizzes, and review exhibits",
    axeViolations,
  }, null, 2));
  assert.equal(axeViolations.length, 0, `Accessibility violations: ${JSON.stringify(axeViolations)}`);
} finally {
  await browser?.close();
  await server?.stop();
}
