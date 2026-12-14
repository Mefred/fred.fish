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
    const changelog = page.locator("#changelog-dialog");
    await changelog.waitFor({ state: "visible" });
    await changelog.getByRole("button", { name: "Close" }).click();
    const roundSettings = page.locator("#settings");
    if (await roundSettings.getAttribute("open") === null) await roundSettings.locator("summary").click();
    await page.locator("#mode").selectOption("quiz");
    await page.locator("#shuffle-questions").uncheck();
    await page.locator("#shuffle-answers").uncheck();
    await page.getByRole("button", { name: "Start new round" }).click();
    const prompt = await page.locator("#prompt").innerText();
    assert.ok(prompt, "the study round should display a question");
    await page.keyboard.press("1");
    await page.keyboard.press("Enter");
    assert.ok(await page.locator("#feedback").isVisible(), "checking a choice should show feedback");
    await page.getByRole("button", { name: /Next question/ }).click();
    await page.reload();
    assert.equal(await changelog.isVisible(), false, "dismissed release should not reopen");
    assert.equal(await page.locator("#seen").innerText(), "1 / 55", "study progress should persist after reload");

    if (await roundSettings.getAttribute("open") === null) await roundSettings.locator("summary").click();
    await page.locator("#mode").selectOption("adaptive");
    await page.locator("#pool").selectOption("due");
    await page.getByRole("button", { name: "Start new round" }).click();
    assert.equal(await page.locator("#prompt").innerText(), prompt, "recently answered questions should be immediately available for adaptive review");
    if (await roundSettings.getAttribute("open") === null) await roundSettings.locator("summary").click();
    await page.locator("#pool").selectOption("all");

    const siteBackground = await page.locator("body").evaluate((body) => getComputedStyle(body).backgroundColor);
    await page.locator("#preferences-open").click();
    await page.locator("#pref-fit").check();
    await page.locator("#preferences-dialog").getByText("Appearance", { exact: true }).click();
    const theme = await page.locator("#recall-lab").getAttribute("data-theme");
    const alternateTheme = theme === "dark" ? "light" : "dark";
    await page.locator("#pref-theme").selectOption(alternateTheme);
    await page.locator("#preferences-dialog").getByRole("button", { name: "Close" }).click();
    await page.reload();
    assert.equal(await page.locator("#recall-lab").getAttribute("data-theme"), alternateTheme, "lab theme should persist");
    assert.equal(await page.locator("body").evaluate((body) => getComputedStyle(body).backgroundColor), siteBackground, "lab theme should leave site chrome readable");

    await page.locator("#toggle-expanded").click();
    assert.equal(await page.locator("#study").evaluate((study) => getComputedStyle(study).position), "fixed", "full quiz should fill the viewport");
    const bounds = await page.locator("#study").boundingBox();
    assert.ok(bounds && Math.abs(bounds.height - viewport.height) < 2 && Math.abs(bounds.width - viewport.width) < 2, "fit mode should use the entire viewport when expanded");
    assert.equal(await page.locator("#quiz-stage").evaluate((stage) => getComputedStyle(stage).overflowY), "auto", "long fitted questions should be scrollable");
    await page.locator("#toggle-expanded").click();
    assert.notEqual(await page.locator("#study").evaluate((study) => getComputedStyle(study).position), "fixed", "exiting full quiz should restore the page layout");

    if (await roundSettings.getAttribute("open") === null) await roundSettings.locator("summary").click();
    await page.locator("#mode").selectOption("quiz");
    await page.locator("#shuffle-questions").uncheck();
    await page.locator("#shuffle-answers").uncheck();
    await page.getByRole("button", { name: "Start new round" }).click();
    const firstAnswer = page.locator("#answers .answer").first();
    const restingBorder = await firstAnswer.evaluate((answer) => getComputedStyle(answer).borderColor);
    const firstPrompt = await page.locator("#prompt").innerText();
    await page.keyboard.press("1");
    assert.equal(await firstAnswer.getAttribute("aria-pressed"), "true", "the numeric shortcut should select the answer");
    assert.equal(await firstAnswer.evaluate((answer) => getComputedStyle(answer).borderColor), restingBorder, "the shortcut should leave the original border color");
    assert.equal(await firstAnswer.evaluate((answer) => getComputedStyle(answer).outlineStyle), "none", "answer focus should not draw a ring");
    await page.keyboard.press("Enter");
    assert.ok(await page.locator("#feedback").isVisible(), "checking a choice should show immediate feedback");
    assert.match(await page.locator("#primary").innerText(), /Next question/, "checking a choice should advance directly to the next-question control");
    await page.keyboard.press("Enter");
    const nextPrompt = page.locator("#prompt");
    assert.notEqual(await nextPrompt.innerText(), firstPrompt, "Enter should advance to the next question");
    assert.equal(await nextPrompt.evaluate((prompt) => getComputedStyle(prompt).outlineStyle), "none", "the new prompt should not draw a focus ring");

    await page.locator("#previous").click();
    await page.locator("#bookmark").click();
    if (await roundSettings.getAttribute("open") === null) await roundSettings.locator("summary").click();
    await page.locator("#pool").selectOption("bookmarked");
    await page.locator("#mode").selectOption("cram");
    await page.getByRole("button", { name: "Start new round" }).click();
    assert.equal(await page.locator("#prompt").innerText(), firstPrompt);
    await page.keyboard.press("1");
    await page.keyboard.press("Enter");
    await page.reload();
    await page.getByRole("button", { name: /Next question/ }).click();
    assert.equal(await page.locator("#prompt").innerText(), firstPrompt, "a queued retry should appear immediately when there are no other questions");
    assert.match(await page.locator("#source-topic").innerText(), /Retry/);

    const redundancyProgress = await page.locator("#seen").innerText();
    await page.getByLabel("Quiz", { exact: true }).selectOption("modules-1-4");
    await page.getByRole("button", { name: "Switch quiz" }).click();
    await page.waitForURL("**/cisco/study/?quiz=modules-1-4");
    await page.getByRole("heading", { name: "Switching Concepts, VLANs, and Inter-VLAN Routing" }).waitFor();
    assert.equal(await page.locator("#seen").innerText(), "0 / 77", "the new quiz should start with its own progress");
    assert.equal(await page.locator("#recall-lab").getAttribute("data-theme"), alternateTheme, "the quizzes should share display preferences");

    if (await roundSettings.getAttribute("open") === null) await roundSettings.locator("summary").click();
    assert.equal(await page.locator('#topic option[value="7"]').innerText(), "7 · DHCPv4 (bonus)");
    await page.locator("#mode").selectOption("quiz");
    await page.locator("#shuffle-answers").uncheck();
    await page.getByRole("button", { name: "Start new round" }).click();
    await page.locator("#jump-open").click();
    assert.equal(await page.locator("#question-index button").count(), 77);
    await page.getByRole("button", { name: "Source question 20, unanswered" }).click();

    const loadImage = locator => locator.evaluate(async image => {
      await image.decode();
      return image.naturalWidth;
    });
    assert.ok(await loadImage(page.locator("#exhibit-img")), "the source exhibit should load");
    await page.locator("#zoom").click();
    await page.getByRole("dialog", { name: "Exhibit", exact: true }).getByRole("button", { name: "Close" }).click();
    assert.equal(await page.getByRole("button", { name: "View answer exhibit" }).count(), 0);
    for (const [row, option] of [[0, 1], [1, 3]]) {
      await page.locator(`[data-focus="option-${option}"]`).click();
      await page.locator(`[data-focus="row-${row}"]`).click();
    }
    await page.getByRole("button", { name: "Check answer" }).click();
    assert.equal(await page.locator("#feedback h3").innerText(), "Correct");
    await page.getByRole("button", { name: "View answer exhibit" }).click();
    const answerExhibit = page.getByRole("dialog", { name: "Answer exhibit" });
    assert.ok(await loadImage(answerExhibit.getByRole("img")), "the answer exhibit should load after checking");
    await answerExhibit.getByRole("button", { name: "Close" }).click();

    await page.getByLabel("Quiz", { exact: true }).selectOption("modules-5-6");
    await page.getByRole("button", { name: "Switch quiz" }).click();
    await page.getByRole("heading", { name: "Redundant Networks" }).waitFor();
    assert.equal(await page.locator("#seen").innerText(), redundancyProgress, "switching should restore the previous quiz’s progress");
    assert.equal(await page.locator("#prompt").innerText(), firstPrompt, "switching should resume the previous round");

    await page.goto(new URL("/cisco/", baseUrl).href);
    await page.getByRole("link", { name: "Modules 1–4", exact: true }).click();
    await page.getByRole("heading", { name: "Switching Concepts, VLANs, and Inter-VLAN Routing" }).waitFor();
    assert.equal(await page.locator("#seen").innerText(), "1 / 77");
    assert.equal(await page.locator("#source-number").innerText(), "Source #20");
    await page.locator("#jump-open").click();
    await page.getByRole("button", { name: "Source question 36, unanswered" }).click();
    assert.equal(await page.locator("#lab-context").isVisible(), false, "question IDs must not share activity content across quizzes");
    await page.locator("#jump-open").click();
    await page.getByRole("button", { name: "Source question 77, unanswered" }).click();
    await page.getByText("Read the SW1 output offline").click();
    assert.match(await page.locator("#lab-context pre").innerText(), /show interfaces trunk/);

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
