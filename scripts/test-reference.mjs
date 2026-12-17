import assert from "node:assert/strict";
import { preview } from "astro";
import { chromium } from "playwright";

const server = await preview({
  server: { host: "127.0.0.1", port: 0 },
  logLevel: "error",
});
try {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      permissions: ["clipboard-read", "clipboard-write"],
    });
    const errors = [];
    page.setDefaultTimeout(4000);
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(
      "http://127.0.0.1:" + server.port + "/cisco/reference/#stick",
    );
    await page.locator("#stick pre").first().waitFor();
    const ids = await page
      .locator("[id]")
      .evaluateAll((nodes) => nodes.map((node) => node.id));
    assert.equal(ids.length, new Set(ids).size);
    const blocks = await page
      .locator("[data-guide] .snippet pre")
      .allTextContents();
    for (const config of blocks.filter(
      (s) => !s.startsWith("show ") && !s.startsWith("ping "),
    )) {
      assert.match(config, /^configure terminal\n.+\nend$/s);
      assert.doesNotMatch(config, /undefined|\[object Object\]/);
    }
    const router = page.locator("#stick .snippet").nth(1);
    await router.locator("button").click();
    assert.equal(
      await page.evaluate(() => navigator.clipboard.readText()),
      await router.locator("code").textContent(),
    );
    const search = page.locator("#reference-search");
    await search.fill("zzzzunknown");
    assert.ok(await page.locator("#reference-empty").isVisible());
    await search.fill("show ip ospf neighbor");
    assert.ok(
      await page.locator('[data-copy="show ip ospf neighbor"]').isVisible(),
    );
    await page.locator("#category-ospf .copy-group").click();
    assert.equal(
      await page.evaluate(() => navigator.clipboard.readText()),
      "show ip ospf neighbor",
    );
    await page.locator("#reset").click();
    await page.setViewportSize({ width: 360, height: 740 });
    await page.locator("#lacp > summary").click();
    await page.locator("#lacp .syntax summary").click();
    await page
      .locator("#lacp .syntax a")
      .filter({ hasText: "channel-group" })
      .click();
    await page.locator("#category-bundle[open]").waitFor();
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      360,
    );
    await page.locator("#jump").selectOption("ssh");
    const secret = page.locator("#ssh pre").first();
    const before = await secret.textContent();
    assert.doesNotMatch(before, /CHANGE-BEFORE-USE/);
    await page.locator("#password").click();
    assert.notEqual(await secret.textContent(), before);
    for (const [guide, terms] of Object.entries({
      hsrp: ["standby GROUP priority", "standby GROUP preempt"],
      sla: ["track ID ip sla"],
      lacp: ["interface port-channel"],
      policy: ["network PREFIX mask"],
    })) {
      const syntax = await page.locator("#" + guide + " .syntax").textContent();
      for (const term of terms) assert.ok(syntax.includes(term), term);
    }
    assert.deepEqual(errors, []);
    console.log(blocks.length + " configuration and check blocks tested");
  } finally {
    await browser.close();
  }
} finally {
  await server.stop();
}
