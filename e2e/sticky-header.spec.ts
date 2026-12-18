import { test, expect } from "@playwright/test";

for (const width of [320, 390, 768, 1024, 1280, 1536]) {
  test(`sticky header stays aligned at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/en/about");
    const header = page.locator(".store-sticky-header");
    const row = header.locator(".store-header-row");
    const logo = header.locator(".store-header-logo");
    const actions = header.locator(".store-header-actions");
    await expect(logo).toBeVisible();
    const before = await logo.boundingBox();
    expect(before).not.toBeNull();
    await page.evaluate(() => {
      const spacer = document.createElement("div");
      spacer.style.height = "1500px";
      document.body.appendChild(spacer);
      window.scrollTo(0, 300);
    });
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(12);
    await expect.poll(async () => Math.abs((await header.boundingBox())?.y ?? 999)).toBeLessThan(2);
    const after = await logo.boundingBox();
    const controls = await actions.boundingBox();
    const rowBox = await row.boundingBox();
    expect(after).not.toBeNull();
    expect(controls).not.toBeNull();
    expect(rowBox).not.toBeNull();
    expect(after!.width).toBeCloseTo(before!.width, 0);
    expect(after!.height).toBeCloseTo(before!.height, 0);
    expect(after!.x).toBeGreaterThanOrEqual(0);
    expect(controls!.x + controls!.width).toBeLessThanOrEqual(width + 1);
    expect(after!.x + after!.width).toBeLessThanOrEqual(controls!.x + 1);
    expect(after!.y).toBeGreaterThanOrEqual(rowBox!.y - 1);
    expect(after!.y + after!.height).toBeLessThanOrEqual(rowBox!.y + rowBox!.height + 1);

    if (width >= 1024) {
      const search = header.locator(".store-header-search");
      await expect(search).toBeVisible();
      const searchBox = await search.boundingBox();
      expect(searchBox!.x).toBeGreaterThanOrEqual(after!.x + after!.width - 1);
      expect(searchBox!.x + searchBox!.width).toBeLessThanOrEqual(controls!.x + 1);
      await search.locator("input").fill("laptop");
      const results = header.locator(".store-header-search-results");
      await expect(results).toBeVisible();
      const popup = await results.boundingBox();
      expect(popup!.y).toBeGreaterThanOrEqual(searchBox!.y + searchBox!.height);
      expect(popup!.x).toBeGreaterThanOrEqual(0);
      expect(popup!.x + popup!.width).toBeLessThanOrEqual(width + 1);
    } else {
      await expect(header.locator(".store-header-search")).toBeHidden();
      await header.getByRole("button", { name: "Search products" }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
    }
  });
}
