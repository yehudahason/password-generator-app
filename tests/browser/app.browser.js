import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import axe from "axe-core";

const root = fileURLToPath(new URL("../../", import.meta.url));
const base = "https://password.test/password-generator-app/";
let browser;

before(async () => { browser = await chromium.launch(); });
after(async () => { await browser?.close(); });

async function open(t, options = {}) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, ...options });
  t.after(() => page.close());
  await page.addInitScript(() => {
    window.copiedPasswords = [];
    window.rejectCopy = false;
    Object.defineProperty(navigator, "clipboard", {
      value: {
        async writeText(password) {
          if (window.rejectCopy) throw new Error("Clipboard denied");
          window.copiedPasswords.push(password);
        },
      },
      configurable: true,
    });
  });
  await page.route("**/*", async (route) => {
    const url = route.request().url();
    if (!url.startsWith(base)) return route.abort();
    const path = resolve(root, new URL(url).pathname.slice(new URL(base).pathname.length) || "index.html");
    return path.startsWith(resolve(root) + sep) && existsSync(path)
      ? route.fulfill({ path })
      : route.fulfill({ status: 404, body: "Not found" });
  });
  await page.goto(base);
  await page.evaluate(() => document.fonts.ready);
  return page;
}

const slider = (page) => page.getByRole("slider", { name: "Character Length" });
const output = (page) => page.getByRole("textbox", { name: "Generated password" });
const copy = (page) => page.getByRole("button", { name: "Copy password" });
const generate = (page) => page.getByRole("button", { name: "GENERATE" });
const choices = (page) => page.getByRole("checkbox");
const focused = (locator) => locator.evaluate((element) => element === document.activeElement);

async function configure(page, length = "12") {
  await slider(page).fill(length);
  for (const choice of await choices(page).all()) await choice.check();
}

test("native controls support keyboard generation and copying with visible focus", async (t) => {
  const page = await open(t);
  assert.equal(await copy(page).isDisabled(), true);
  assert.equal(await output(page).inputValue(), "");
  await page.keyboard.press("Tab");
  assert.ok(await focused(output(page)));
  await page.keyboard.press("Tab");
  assert.ok(await focused(slider(page)));
  assert.equal(await slider(page).evaluate(el => getComputedStyle(el).outlineStyle), "solid");
  await page.keyboard.press("End");
  assert.equal(await slider(page).inputValue(), "20");
  assert.equal(await page.locator("#lengthValue").textContent(), "20");
  for (const choice of await choices(page).all()) {
    await page.keyboard.press("Tab");
    assert.ok(await focused(choice));
    await page.keyboard.press("Space");
    assert.ok(await choice.isChecked());
  }
  await page.keyboard.press("Tab");
  assert.ok(await focused(generate(page)));
  await page.keyboard.press("Enter");
  const password = await output(page).inputValue();
  assert.equal(password.length, 20);
  assert.match(password, /[A-Z]/);
  assert.match(password, /[a-z]/);
  assert.match(password, /[0-9]/);
  assert.match(password, /[^a-zA-Z0-9]/);
  assert.ok(await focused(generate(page)));
  assert.match(await page.locator("#generationStatus").textContent(), /20 characters/);
  assert.ok(!(await copy(page).isDisabled()));
  for (let i = 0; i < 6; i++) await page.keyboard.press("Shift+Tab");
  assert.ok(await focused(copy(page)));
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => window.copiedPasswords.length === 1);
  assert.deepEqual(await page.evaluate(() => window.copiedPasswords), [password]);
  assert.equal(await page.locator(".copied").textContent(), "COPIED");
  assert.match(await page.locator("#copyStatus").textContent(), /copied to clipboard/);
});

test("validation is inline, focuses the relevant control and clears stale strength", async (t) => {
  const page = await open(t);
  let dialogs = 0;
  page.on("dialog", async (dialog) => { dialogs++; await dialog.dismiss(); });
  await generate(page).click();
  assert.ok(await focused(slider(page)));
  assert.match(await page.getByRole("alert").textContent(), /1 to 20/);
  assert.equal(await slider(page).getAttribute("aria-invalid"), "true");
  await slider(page).fill("12");
  await generate(page).click();
  assert.ok(await focused(choices(page).first()));
  assert.match(await page.getByRole("alert").textContent(), /Select at least one/);
  assert.equal(await choices(page).first().getAttribute("aria-describedby"), "settingsError");
  await configure(page, "2");
  assert.match(await page.getByRole("alert").textContent(), /at least 4/);
  assert.equal(await page.locator(".state").textContent(), "");
  await slider(page).fill("12");
  assert.equal(await page.getByRole("alert").textContent(), "");
  assert.equal(await page.locator("[aria-invalid=true]").count(), 0);
  assert.equal(await page.locator(".state").textContent(), "STRONG");
  for (const choice of await choices(page).all()) await choice.uncheck();
  assert.equal(await page.locator(".state").textContent(), "");
  assert.equal(await page.locator(".bars").getAttribute("class"), "bars");
  assert.equal(dialogs, 0);
});

test("copy failure is announced and selects the actual password for manual copying", async (t) => {
  const page = await open(t);
  await configure(page);
  await generate(page).click();
  await page.evaluate(() => { window.rejectCopy = true; });
  await copy(page).click();
  await page.waitForFunction(() => document.getElementById("copyStatus").textContent.includes("Copy failed"));
  assert.ok(await page.locator("#copyStatus").isVisible());
  assert.ok(await focused(output(page)));
  assert.equal(await output(page).evaluate(el => el.selectionEnd - el.selectionStart), 12);
  await generate(page).click();
  assert.equal(await page.locator("#copyStatus").textContent(), "");
});

test("strength changes and regeneration replace the result without leaving stale feedback", async (t) => {
  const page = await open(t);
  await configure(page);
  assert.match(await page.locator("#strengthStatus").textContent(), /STRONG/);
  await generate(page).click();
  await copy(page).click();
  await page.waitForFunction(() => document.querySelector(".copied").textContent === "COPIED");
  await slider(page).fill("6");
  assert.equal(await page.locator(".state").textContent(), "WEAK");
  await generate(page).click();
  assert.equal((await output(page).inputValue()).length, 6);
  assert.equal(await page.locator(".copied").textContent(), "");
});

test("responsive layout preserves long passwords, errors and copy feedback", async (t) => {
  const page = await open(t);
  for (const width of [320, 375, 600, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await configure(page, "20");
    await generate(page).click();
    await copy(page).click();
    await page.waitForFunction(() => document.querySelector(".copied").textContent === "COPIED");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `horizontal overflow at ${width}px`);
    await page.waitForFunction(() => {
      const display = document.getElementById("password");
      return display.scrollHeight <= display.clientHeight + 1;
    });
    assert.equal(await output(page).evaluate(el => el.scrollWidth <= el.clientWidth + 1), true);
    await slider(page).fill("1");
    await generate(page).click();
    assert.ok(await page.getByRole("alert").isVisible());
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    const button = await generate(page).boundingBox();
    const card = await page.locator(".card").boundingBox();
    assert.ok(button.y + button.height <= card.y + card.height);
  }
});

test("forced colors preserve native controls and a text copy affordance", async (t) => {
  const page = await open(t, { forcedColors: "active" });
  await configure(page);
  await choices(page).first().focus();
  assert.equal(await choices(page).first().evaluate(el => getComputedStyle(el).appearance), "auto");
  assert.equal(await slider(page).evaluate(el => getComputedStyle(el).appearance), "auto");
  await generate(page).click();
  assert.ok(await page.locator(".copy-label").isVisible());
  assert.equal(await page.locator(".copy-btn img").isVisible(), false);
  assert.equal(await page.locator(".bars .bar1").evaluate(el => getComputedStyle(el).forcedColorAdjust), "none");
});

test("axe finds no WCAG A/AA violations in initial, invalid and generated states", async (t) => {
  const page = await open(t);
  await page.addScriptTag({ content: axe.source });
  const audit = async (label) => {
    const { violations } = await page.evaluate(() => window.axe.run({
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
    }));
    assert.deepEqual(violations.map(({ id, nodes }) => ({ id, targets: nodes.map(node => node.target), summary: nodes.map(node => node.failureSummary) })), [], label);
  };
  await audit("initial");
  await generate(page).click();
  await audit("invalid");
  await configure(page);
  await generate(page).click();
  await audit("generated desktop");
  await page.setViewportSize({ width: 375, height: 812 });
  await audit("generated mobile");
});
