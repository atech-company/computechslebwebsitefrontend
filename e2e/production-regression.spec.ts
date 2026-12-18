import { test, expect } from "@playwright/test";

test("QA-101 homepage renders and links to customer pages", async ({ page }) => {
  const response = await page.goto("/en");
  expect(response?.ok()).toBe(true);
  await expect(page.getByRole("link", { name: /about us/i }).first()).toBeAttached();
  await expect(page.getByRole("link", { name: /contact us/i }).first()).toBeAttached();
  await expect(page.locator("body")).toContainText("Computechs");
});

test("QA-102 no empty brand cards", async ({ page }) => {
  const response = await page.goto("/en/brands");
  expect(response?.ok()).toBe(true);
  await expect(page.getByRole("heading", { name: /shop by brands/i })).toBeVisible();
  await expect(page.locator("main").getByText(/^0 products$/i)).toHaveCount(0);
});

test("QA-103 Arabic document direction", async ({ page }) => {
  const response = await page.goto("/ar");
  expect(response?.ok()).toBe(true);
  await expect(page.locator("html")).toHaveAttribute("lang", /^ar/);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
});

test("QA-104 storefront has no horizontal overflow", async ({ page }) => {
  await page.goto("/en");
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
});

test("QA-105 public account offers email login without unavailable SMS notice", async ({ page }) => {
  const response = await page.goto("/en/account");
  expect(response?.ok()).toBe(true);
  await expect(page.locator('input[type="email"]').first()).toBeVisible();
  await expect(page.locator("body")).not.toContainText(/SMS provider (is required|must be configured)/i);
});

test("QA-106 shop and product route", async ({ page }) => {
  const response = await page.goto("/en/shop");
  expect(response?.ok()).toBe(true);
  const item = page.locator('a[href*="/product/"]').first();
  await expect(item).toBeAttached();
  const href = await item.getAttribute("href");
  expect(href).toBeTruthy();
  const product = await page.goto(href!);
  expect(product?.ok()).toBe(true);
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
});

test("QA-107 homepage runtime errors and same-origin server failures", async ({ page, baseURL }, testInfo) => {
  const errors: string[] = [];
  const origin = new URL(baseURL!).origin;
  page.on("pageerror", error => errors.push(error.message));
  page.on("response", response => {
    if (new URL(response.url()).origin === origin && response.status() >= 500) {
      errors.push(`${response.status()} ${new URL(response.url()).pathname}`);
    }
  });
  await page.goto("/en", { waitUntil: "load" });
  await testInfo.attach("runtime-errors", { body: JSON.stringify(errors, null, 2), contentType: "application/json" });
  expect(errors).toEqual([]);
});
