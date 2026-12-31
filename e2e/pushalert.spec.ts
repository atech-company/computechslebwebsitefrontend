import { expect, test } from "@playwright/test";

test("PushAlert worker is available at the site root", async ({ request }) => {
  const response = await request.get("/sw.js");
  expect(response.ok()).toBe(true);
  expect(response.headers()["content-type"]).toContain("javascript");
  expect(await response.text()).toContain('importScripts("https://cdn.pushalert.co/sw-92407.js")');
});

for (const locale of ["en", "ar"]) {
  test(`PushAlert script loads on the ${locale} storefront`, async ({ page }) => {
    await page.goto(`/${locale}`, { waitUntil: "domcontentloaded" });
    await expect(page.locator('script[src="https://cdn.pushalert.co/unified_993d537ad5794c0a65921e6822291db8.js"]')).toHaveCount(1);
  });
}
