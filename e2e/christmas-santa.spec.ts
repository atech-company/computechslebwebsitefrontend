import { test, expect } from "@playwright/test";

for (const width of [390, 1440]) {
  test(`seasonal mode is isolated and contains no Santa at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.addInitScript(() => localStorage.setItem("computechs-christmas-theme", "on"));
    await page.goto("/en/about");
    await expect(page.locator(".christmas-santa-sky, .christmas-santa-flight")).toHaveCount(0);
    await expect(page.locator("html")).toHaveAttribute("data-christmas", "on");
    await page.getByRole("button", { name: /theme on/i }).click();
    await expect(page.locator("html")).toHaveAttribute("data-christmas", "off");
    await expect(page.locator(".christmas-site-snow")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /theme off/i })).toBeVisible();
  });
}
