import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { preview } from "vite";

const output = process.env.ACCEPTANCE_OUTPUT || "artifacts/acceptance";
await mkdir(output, { recursive: true });
const server = await preview({
  preview: { host: "127.0.0.1", port: 4174, strictPort: true },
});
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
  args: [
    "--no-sandbox",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
  ],
});
async function newContext(options) {
  const context = await browser.newContext(options);
  context.setDefaultTimeout(15000);
  return context;
}
const results = [];
const sizes = [
  [360, 800],
  [375, 812],
  [390, 844],
  [430, 932],
  [768, 1024],
  [1440, 900],
  [844, 390],
];
const url = "http://127.0.0.1:4174";
const region = (page, name) =>
  page.locator(
    {
      welcome: ".entrance",
      cake: ".birthday",
      lanterns: ".lanterns",
      gallery: ".memories",
      letter: ".letter",
      wishes: ".wishes",
      finale: ".finale",
    }[name],
  );
async function scene(page, name, label) {
  console.log("Checking", label);
  await region(page, name).waitFor();
  await page.locator(".scene-enter-active").waitFor({ state: "detached" });
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
  const geometry = await page.evaluate(() => ({
    width: innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  assert.ok(
    geometry.scrollWidth <= geometry.width,
    `${label}: horizontal overflow ${JSON.stringify(geometry)}`,
  );
  const small = await page.locator("button:visible").evaluateAll((buttons) =>
    buttons
      .filter((button) => {
        const box = button.getBoundingClientRect();
        return box.width < 43.5 || box.height < 43.5;
      })
      .map((button) => button.textContent.trim()),
  );
  assert.deepEqual(small, [], `${label}: undersized touch targets`);
  await page.screenshot({ path: `${output}/${label}.png`, fullPage: true });
}
async function tap(page, name) {
  console.log("Tapping", name);
  const button = page.getByRole("button", { name, exact: true });
  await button.tap();
}
try {
  for (const [width, height] of process.env.ACCEPTANCE_SKIP_VIEWPORTS
    ? []
    : sizes) {
    const context = await newContext({
      viewport: { width, height },
      hasTouch: true,
      isMobile: width < 500,
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("response", (response) => {
      if (response.status() >= 400)
        errors.push(`${response.status()} ${response.url()}`);
    });
    page.on("requestfailed", (request) =>
      errors.push(`${request.failure()?.errorText} ${request.url()}`),
    );
    const requests = [];
    page.on("request", (request) => requests.push(request.url()));
    await page.goto(url);
    await scene(page, "welcome", `${width}x${height}-welcome`);
    assert.ok(
      !requests.some((url) =>
        /BirthdayCake|ThreeScene|BirthdayEnvelope|LanternGarden|three\.module|fallingStars/.test(
          url,
        ),
      ),
      "3D code loaded on welcome",
    );
    assert.equal(
      requests.filter((url) => /\/photos\//.test(url)).length,
      1,
      "Welcome downloaded gallery photos",
    );
    await tap(page, "Let's celebrate");
    await page.locator(".cake-stage canvas").waitFor();
    await scene(page, "cake", `${width}x${height}-cake`);
    await tap(page, "Tap to blow instead");
    assert.equal(
      await page
        .getByRole("button", { name: "Wish made!", exact: true })
        .isDisabled(),
      true,
    );
    await tap(page, "Continue to our memories");
    await scene(page, "lanterns", `${width}x${height}-lanterns`);
    await page.locator(".lantern-stage canvas").waitFor();
    await tap(page, "01 Kindness");
    assert.equal(
      await page
        .getByRole("button", { name: "01 Kindness", exact: true })
        .getAttribute("aria-expanded"),
      "true",
    );
    await tap(page, "Visit our memories");
    await page.locator(".three-gallery canvas").waitFor();
    await page.locator(".gallery-status").waitFor({ state: "detached" });
    const photos = page.locator(".memory-card");
    await photos.nth(3).tap();
    assert.equal(await photos.nth(3).getAttribute("aria-pressed"), "true");
    await scene(page, "gallery", `${width}x${height}-gallery`);
    await tap(page, "Open my letter");
    await page.locator(".envelope-canvas canvas").waitFor();
    await scene(page, "letter", `${width}x${height}-envelope`);
    await tap(page, "Open Faridah’s birthday envelope");
    await page.locator(".letter-scroll").waitFor();
    await scene(page, "letter", `${width}x${height}-letter`);
    const scrollable = await page
      .locator(".letter-scroll")
      .evaluate((element) => {
        element.scrollTop = element.scrollHeight;
        return {
          scrollable: element.scrollHeight > element.clientHeight,
          reachedEnd: element.scrollTop > 0,
        };
      });
    assert.ok(
      scrollable.scrollable && scrollable.reachedEnd,
      "Letter cannot scroll",
    );
    await tap(page, "Read the wishes");
    await scene(page, "wishes", `${width}x${height}-wishes`);
    await tap(page, "01 Protection");
    assert.equal(
      await page
        .getByRole("button", { name: /01 Protection/ })
        .getAttribute("aria-expanded"),
      "true",
    );
    await tap(page, "One last moment");
    await scene(page, "finale", `${width}x${height}-finale`);
    await tap(page, "Previous scene");
    await region(page, "wishes").waitFor();
    await tap(page, "Home");
    await region(page, "welcome").waitFor();
    assert.deepEqual(errors, [], "Browser console/network failures");
    results.push({
      viewport: `${width}x${height}`,
      scenes: 7,
      overflow: "none",
      touchTargets: "pass",
      navigation: "pass",
      errors,
    });
    await context.close();
  }
  // Isolate visual motion from the orbit comparison and verify real touch gestures.
  const context = await newContext({
    viewport: { width: 360, height: 800 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  await page.goto(url);
  await tap(page, "Let's celebrate");
  const canvas = page.locator(".cake-stage canvas");
  await canvas.waitFor();
  await canvas.scrollIntoViewIfNeeded();
  const bounds = await canvas.boundingBox();
  const before = await canvas.screenshot();
  const cdp = await context.newCDPSession(page);
  const x = bounds.x + bounds.width / 2,
    y = bounds.y + bounds.height / 2;
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x, y }],
  });
  for (let offset = 10; offset <= 80; offset += 10)
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: x + offset, y }],
    });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  assert.ok(
    !before.equals(await canvas.screenshot()),
    "Horizontal touch orbit had no visible effect",
  );
  const initialScroll = await page.evaluate(() => scrollY);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x, y }],
  });
  for (let offset = 15; offset <= 120; offset += 15)
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x, y: y - offset }],
    });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  assert.ok(
    (await page.evaluate(() => scrollY)) > initialScroll,
    "Canvas blocked vertical touch scrolling",
  );
  // A fling consumes the first touch while inertia is active; wait for it to settle.
  let lastScroll = -1,
    stableFrames = 0;
  for (let attempt = 0; attempt < 60 && stableFrames < 3; attempt++) {
    const position = await page.evaluate(() => scrollY);
    stableFrames = Math.abs(position - lastScroll) < 0.5 ? stableFrames + 1 : 0;
    lastScroll = position;
    await page.waitForTimeout(50);
  }
  await tap(page, "Letter");
  await page.locator(".envelope-wrap").waitFor();
  await tap(page, "Read your note · skip animation");
  await page.locator(".letter-scroll").waitFor();
  await context.close();
  results.push({
    reducedMotion: true,
    horizontalTouchOrbit: "pass",
    verticalTouchScroll: "pass",
    skipEnvelope: "pass",
  });
  // No access to a real microphone is needed for denial/unavailable checks.
  console.log("Touch gestures and reduced motion passed");
  for (const state of ["denied", "unavailable", "no-webgl", "missing-photo"]) {
    console.log("Checking fallback", state);
    const context = await newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    });
    if (state === "denied")
      await context.addInitScript(() => {
        navigator.mediaDevices.getUserMedia = async () => {
          throw new DOMException("Denied", "NotAllowedError");
        };
      });
    if (state === "unavailable")
      await context.addInitScript(() =>
        Object.defineProperty(navigator, "mediaDevices", { value: undefined }),
      );
    if (state === "no-webgl")
      await context.addInitScript(() => {
        const original = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, ...args) {
          return type.startsWith("webgl")
            ? null
            : original.call(this, type, ...args);
        };
      });
    const page = await context.newPage();
    if (state === "missing-photo")
      await page.route(
        "**/photos/faridah/faridah-portrait-blue.jpeg",
        (route) => route.abort(),
      );
    await page.goto(url);
    await tap(page, "Let's celebrate");
    if (state === "denied" || state === "unavailable") {
      await tap(page, "Blow out the candles");
      await page.getByText(/You can (still )?tap to blow/).waitFor();
      await tap(page, "Tap to blow instead");
    } else if (state === "no-webgl") {
      await page.locator(".cake-stage.webgl-unavailable").waitFor();
      await tap(page, "Tap to blow instead");
      await tap(page, "Letter");
      await tap(page, "Read your note · skip animation");
      await page.locator(".letter-scroll").waitFor();
    } else {
      await tap(page, "Memories");
      await tap(page, "Visit our memories");
      await page
        .getByRole("img", { name: /blue headscarf — photo unavailable/ })
        .waitFor();
      await page.locator(".memory-card").nth(1).tap();
      assert.equal(
        await page.locator(".memory-card").nth(1).getAttribute("aria-pressed"),
        "true",
      );
    }
    results.push({ fallback: state, result: "pass" });
    await context.close();
  }
  await writeFile(
    `${output}/results.json`,
    JSON.stringify(results, null, 2) + "\n",
  );
  console.log(JSON.stringify(results, null, 2));
} finally {
  await browser.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
}
