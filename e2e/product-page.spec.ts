import { test, expect, type Page } from "@playwright/test";

const PRODUCT = "/en/product/elegoo-centauri-carbon-2-combo-fdm-3d-printer";
const PRODUCT_AR = "/ar/product/elegoo-centauri-carbon-2-combo-fdm-3d-printer";
const ELITE = PRODUCT;
const ELITE_AR = PRODUCT_AR;
const VIEWPORTS = [390, 768, 1440];

async function dismissSponsor(page: Page) {
  const dismiss = page.getByRole("button", { name: /not now|ليس الآن|close advertisement|إغلاق الإعلان/i });
  try {
    await dismiss.first().waitFor({ timeout: 5000 });
    await dismiss.first().click({ timeout: 3000 });
    await page.waitForTimeout(200);
  } catch {
    /* popup may be absent */
  }
}

async function openProduct(page: Page, path: string) {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto(path, { waitUntil: "domcontentloaded" });
  await dismissSponsor(page);
  await page.getByTestId("product-gallery-stage").waitFor({ state: "visible", timeout: 30_000 });
  return errors;
}

test.describe("product details layout", () => {
  for (const width of VIEWPORTS) {
    test(`product details have no page overflow at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const errors = await openProduct(page, PRODUCT);

      const heading = page.locator("h1").first();
      await expect(heading).toBeVisible();

      const stage = page.getByTestId("product-gallery-stage");
      const img = stage.locator("img").first();
      await expect(img).toBeVisible();
      await expect
        .poll(async () => img.evaluate((el) => (el as HTMLImageElement).naturalWidth), {
          timeout: 20_000,
        })
        .toBeGreaterThan(0);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(1);

      if (width >= 1024) {
        const headingBox = await heading.boundingBox();
        const stageBox = await stage.boundingBox();
        expect(headingBox).toBeTruthy();
        expect(stageBox).toBeTruthy();
        expect(headingBox!.x).toBeGreaterThan(width * 0.35);
        expect(stageBox!.height).toBeLessThanOrEqual(560);
        await expect(page.getByRole("button", { name: /add to cart|أضف إلى السلة/i }).first()).toBeVisible();
      }

      const thumbs = page.getByTestId("product-thumbs");
      if (await thumbs.count()) {
        const thumbOverflow = await thumbs.evaluate((el) => el.scrollWidth > el.clientWidth + 4);
        expect(thumbOverflow || (await thumbs.evaluate((el) => el.scrollWidth <= el.clientWidth + 1))).toBeTruthy();
        const pageOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(pageOverflow).toBeLessThanOrEqual(1);
      }

      const noisy = errors.filter(
        (text) => !/favicon|hydration|Download the React DevTools/i.test(text),
      );
      expect(noisy, noisy.join("\n")).toEqual([]);
    });
  }

  test("Arabic layout does not overflow", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openProduct(page, PRODUCT_AR);
    await expect(page.locator("[dir=rtl]").first()).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test("dark theme does not overflow", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.addInitScript(() => localStorage.setItem("theme", "dark"));
    await openProduct(page, PRODUCT);
    await page.locator("html").evaluate((el) => el.classList.add("dark"));
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test("add to cart control remains usable", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openProduct(page, PRODUCT);
    const add = page.getByRole("button", { name: /add to cart/i }).first();
    await expect(add).toBeVisible();
    await add.click();
    await expect(add).toBeEnabled();
  });

  test("single-image product from shop stays in viewport", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/en/shop", { waitUntil: "domcontentloaded" });
    await dismissSponsor(page);
    const first = page.locator('a[href*="/en/product/"]').first();
    await first.click();
    await page.getByTestId("product-gallery-stage").waitFor({ state: "visible", timeout: 30_000 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test("product navigation resets scroll and exposes product structured data", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/en/shop", { waitUntil: "domcontentloaded" });
    await dismissSponsor(page);

    const productLink = page.locator('article a[href*="/en/product/"]').first();
    await page.evaluate(() => window.scrollTo(0, 800));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    await productLink.evaluate((link) => (link as HTMLAnchorElement).click());
    await page.getByTestId("product-gallery-stage").waitFor({
      state: "visible",
      timeout: 30_000,
    });

    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThanOrEqual(1);

    const productSchema = await page
      .locator('script[type="application/ld+json"]')
      .evaluateAll((scripts) =>
        scripts
          .map((script) => JSON.parse(script.textContent || "{}"))
          .find((value) =>
            value?.["@graph"]?.some(
              (item: { "@type"?: string }) => item["@type"] === "Product",
            ),
          ),
      );
    const product = productSchema["@graph"].find(
      (item: { "@type"?: string }) => item["@type"] === "Product",
    );
    expect(product.name).toBeTruthy();
    expect(product.offers.priceCurrency).toBe("USD");
    expect(product.offers.availability).toMatch(/schema\.org\/(InStock|OutOfStock)$/);
  });
});


test.describe("product photo viewer dismissal", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  for (const [locale, path] of [["English", ELITE], ["Arabic", ELITE_AR]] as const) {
    test(`close enlarged photo with a real touch tap in ${locale}`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await openProduct(page, path);
      const open = page.getByTestId("product-gallery-zoom-open");
      const viewer = page.getByTestId("product-gallery-zoom-dialog");
      const close = page.getByTestId("product-gallery-zoom-close");

      for (let attempt = 0; attempt < 2; attempt++) {
        await open.tap();
        await expect(viewer).toBeVisible();
        await expect(close).toBeVisible();
        const bounds = await close.boundingBox();
        expect(bounds).not.toBeNull();
        expect(bounds!.width).toBeGreaterThanOrEqual(44);
        expect(bounds!.height).toBeGreaterThanOrEqual(44);
        expect(bounds!.y).toBeGreaterThanOrEqual(0);
        expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(844);
        const receivesTap = await close.evaluate((button) => {
          const rect = button.getBoundingClientRect();
          const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
          return hit !== null && button.contains(hit);
        });
        expect(receivesTap, "image must not cover the close button").toBe(true);
        await close.tap();
        await expect(viewer).toHaveCount(0);
      }
      await expect(open).toBeFocused();
    });
  }

  test("close from short mobile viewport, backdrop and Escape", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 580 });
    await openProduct(page, ELITE);
    const open = page.getByTestId("product-gallery-zoom-open");
    const viewer = page.getByTestId("product-gallery-zoom-dialog");
    await open.tap();
    await expect(viewer).toBeVisible();
    await page.getByTestId("product-gallery-zoom-close").tap();
    await expect(viewer).toHaveCount(0);

    await open.tap();
    await expect(viewer).toBeVisible();
    // A corner of the padded viewer is outside the photo and the close control.
    await page.touchscreen.tap(4, 4);
    await expect(viewer).toHaveCount(0);

    await open.tap();
    await expect(viewer).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(viewer).toHaveCount(0);
    await expect(open).toBeFocused();
  });
});
