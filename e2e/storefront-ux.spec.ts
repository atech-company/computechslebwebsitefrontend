import { expect, test, type Page } from "@playwright/test";
import sponsor from "../content/sponsor-popup.json";

async function disableSeasonalUi(page: Page) {
  await page.addInitScript((id) => {
    localStorage.setItem("computechs-christmas-theme", "off");
    localStorage.setItem(`computechs-sponsor:${id}`, String(Date.now()));
  }, sponsor.id);
}

for (const width of [390, 768, 1440]) {
  test(`premium storefront layout at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width < 800 ? 844 : 900 });
    await disableSeasonalUi(page);
    await page.goto("/en", { waitUntil: "domcontentloaded" });

    const header = page.locator(".store-sticky-header");
    await expect(header).toBeVisible();
    const headerBox = await header.boundingBox();
    expect(headerBox).toBeTruthy();
    expect(headerBox!.height).toBeLessThanOrEqual(width >= 1024 ? 110 : 66);

    const companyNav = header.getByRole("navigation", { name: "Company navigation" });
    await expect(companyNav).toHaveCount(0);

    if (width < 1280) {
      await header.getByRole("button", { name: /menu/i }).click();
      const menu = page.getByRole("dialog", { name: "COMPUTECHS" });
      await expect(menu.getByRole("link", { name: "About Us" })).toBeVisible();
      await expect(menu.getByRole("link", { name: "Contact Us" })).toBeVisible();
      await expect(menu.getByRole("link", { name: /WhatsApp support/i })).toBeVisible();
      await page.keyboard.press("Escape");
    }

    const card = page.locator(".perf-product-card").first();
    await expect(card).toBeVisible();
    await card.scrollIntoViewIfNeeded();
    const cardBox = await card.boundingBox();
    const stageBox = await card.locator(".catalog-stage").boundingBox();
    expect(cardBox).toBeTruthy();
    expect(stageBox).toBeTruthy();
    expect(cardBox!.height).toBeLessThanOrEqual(380);
    expect(stageBox!.height / cardBox!.height).toBeGreaterThan(0.34);
    await expect(card.locator("canvas")).toHaveCount(0);
    await expect(card.locator(".catalog-stage")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(card).toHaveCSS("border-top-left-radius", width < 768 ? "10px" : "14px");
    const image = card.locator(".store-card-image").first();
    const longestTransition = () => image.evaluate((element) =>
      Math.max(...getComputedStyle(element).transitionDuration.split(",").map((value) => parseFloat(value))),
    );
    await expect.poll(longestTransition).toBeGreaterThan(0.1);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect.poll(longestTransition).toBeLessThan(0.01);

    if (width < 640) {
      const sku = card.getByText(/^SKU\s/i);
      if (await sku.count()) await expect(sku).toBeHidden();
      await expect(page.getByRole("link", { name: "Chat on WhatsApp" })).toBeHidden();
    } else if (width >= 1024) {
      await expect(page.getByRole("link", { name: "Chat on WhatsApp" })).toBeVisible();
    }

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });
}

test("mobile catalog filters and sorting stay usable", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await disableSeasonalUi(page);
  await page.goto("/en/shop", { waitUntil: "domcontentloaded" });
  const filters = page.getByRole("button", { name: /filters/i });
  const sort = page.locator("#catalog-sort");
  await expect(filters).toBeVisible();
  await expect(sort).toBeVisible();
  const sortBox = await sort.boundingBox();
  expect(sortBox).toBeTruthy();
  expect(sortBox!.x + sortBox!.width).toBeLessThanOrEqual(391);
  await filters.click();
  const dialog = page.locator("#catalog-mobile-filter-popover");
  await expect(dialog).toBeVisible();
  await expect(page.getByLabel(/search/i).last()).toBeVisible();
  await dialog.locator('input[name="on_sale"]').check();
  await expect(page).not.toHaveURL(/on_sale=true/);
  await dialog.getByRole("button", { name: /apply/i }).click();
  await expect(page).toHaveURL(/on_sale=true/);
  await expect(dialog).toBeHidden();
});

test("mobile filters open before hydration", async ({ browser }) => {
  const context = await browser.newContext({
    baseURL: process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000",
    viewport: { width: 390, height: 844 },
  });
  try {
    const page = await context.newPage();
    await page.route("**/_next/static/chunks/**", (route) => route.abort());
    await page.goto("/en/shop", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Filters", exact: true }).click();
    const dialog = page.locator("#catalog-mobile-filter-popover");
    await expect(dialog).toBeVisible();
    await dialog.locator('input[name="on_sale"]').check();
    await dialog.getByRole("button", { name: /apply/i }).click();
    await expect(page).toHaveURL(/on_sale=true/);
  } finally {
    await context.close();
  }
});

test("Arabic mobile filters open from the right and close with Escape", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await disableSeasonalUi(page);
  await page.goto("/ar/shop", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "التصفية", exact: true }).click();
  const dialog = page.locator("#catalog-mobile-filter-popover");
  await expect(dialog).toBeVisible();
  const box = await dialog.boundingBox();
  expect(box).toBeTruthy();
  expect(box!.x + box!.width).toBeGreaterThanOrEqual(389);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

for (const theme of ["light", "dark"] as const) {
  test(`homepage promo banners stay readable in ${theme} mode`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await disableSeasonalUi(page);
    await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
    await page.goto("/en", { waitUntil: "domcontentloaded" });
    const banners = page.locator(".store-promo-banner");
    await expect(banners).toHaveCount(3);
    await expect(banners.nth(0)).toHaveCSS("background-color", "rgb(11, 17, 32)");
    await expect(banners.nth(0)).toHaveCSS("color", "rgb(255, 255, 255)");
    await expect(banners.nth(1)).not.toHaveCSS("background-color", "rgb(255, 255, 255)");
    await expect(banners.nth(1)).toHaveCSS("color", "rgb(255, 255, 255)");
  });

  test(`product photo area is transparent in ${theme} mode`, async ({ page }) => {
    await disableSeasonalUi(page);
    await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
    await page.goto("/en/shop", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveClass(new RegExp(`\\b${theme}\\b`));
    const stage = page.locator(".perf-product-card .catalog-stage").first();
    await expect(stage).toBeVisible();
    await expect(stage).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(stage.locator("canvas")).toHaveCount(0);
  });
}
