import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
(async () => {
  const server = await preview({
    preview: { host: "127.0.0.1", port: 4175, strictPort: true },
  });
  const browser = await chromium.launch({
    executablePath:
      process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
    args: [
      "--no-sandbox",
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
    ],
  });
  try {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    });
    context.setDefaultTimeout(15000);
    const page = await context.newPage();
    const errors = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("http://127.0.0.1:4175");
    await page.getByRole("button", { name: "Let's celebrate" }).tap();
    await page.locator(".cake-stage canvas").waitFor();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.locator(".experience.reduced-motion").waitFor();
    await page.locator(".scene-enter-active").waitFor({ state: "detached" });
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
    const cake = page.locator(".cake-stage canvas");
    const before = await cake.screenshot();
    await page.waitForTimeout(250);
    assert.ok(
      before.equals(await cake.screenshot()),
      "Cake still animates after live reduced-motion change",
    );
    await page.getByRole("button", { name: "Memories", exact: true }).tap();
    const lantern = page.locator(".lantern-stage canvas");
    await lantern.waitFor();
    await lantern.scrollIntoViewIfNeeded();
    await page.locator(".scene-enter-active").waitFor({ state: "detached" });
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
    const lanternBounds = await lantern.boundingBox();
    await page.touchscreen.tap(
      lanternBounds.x + lanternBounds.width * 0.1,
      lanternBounds.y + lanternBounds.height * 0.53,
    );
    await page.waitForTimeout(50);
    assert.equal(
      await page
        .getByRole("button", { name: "01 Kindness", exact: true })
        .getAttribute("aria-expanded"),
      "true",
      "Touching the first brass lantern did not reveal its note",
    );
    const lanternStill = await lantern.screenshot();
    await page.waitForTimeout(250);
    assert.ok(
      lanternStill.equals(await lantern.screenshot()),
      "Lanterns still sway with reduced motion",
    );
    await page.getByRole("button", { name: "Visit our memories" }).tap();
    await page.locator(".gallery-status").waitFor({ state: "detached" });
    const gallery = page.locator(".three-gallery canvas");
    await gallery.waitFor();
    await gallery.scrollIntoViewIfNeeded();
    const b = await gallery.boundingBox();
    await page.touchscreen.tap(b.x + b.width * 0.23, b.y + b.height * 0.5);
    await page.waitForTimeout(50);
    assert.equal(
      await page.locator(".memory-card").nth(3).getAttribute("aria-pressed"),
      "true",
      "Canvas touch did not select the visible left photo",
    );
    const still = await gallery.screenshot();
    await page.waitForTimeout(250);
    assert.ok(
      still.equals(await gallery.screenshot()),
      "Gallery still animates with reduced motion",
    );
    await page.getByRole("button", { name: "Letter", exact: true }).tap();
    await page
      .getByRole("button", { name: "Open Faridah’s birthday envelope" })
      .tap();
    await page.locator(".letter-scroll").waitFor();
    await page.getByRole("button", { name: "Read the wishes" }).tap();
    await page.getByRole("button", { name: "One last moment" }).tap();
    await page.getByRole("button", { name: "Revisit the celebration" }).tap();
    assert.deepEqual(errors, []);
    console.log(
      JSON.stringify({
        browser: browser.version(),
        consoleErrors: errors,
        liveReducedMotion: "pass",
        canvasPhotoSelection: "pass",
        lanternSelection: "pass",
        lanternReducedMotion: "pass",
      }),
    );
  } finally {
    await browser.close();
    await new Promise((resolve) => server.httpServer.close(resolve));
  }
})();
