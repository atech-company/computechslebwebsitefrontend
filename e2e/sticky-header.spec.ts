import { test, expect } from "@playwright/test";

for (const width of [390, 768, 1440]) {
  test(`sticky header stays aligned at ${width}px`, async ({ page }) => {
    await page.route("**/api/search?*", (route) => route.fulfill({
      json: { products: [{ id: 1, name: "Test laptop", slug: "test-laptop", formattedPrice: "$100.00", image: null, brands: [] }], categories: [] },
    }));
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
      await search.locator("input").click();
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

for (const theme of ["light", "dark"] as const) {
  test(`header logo retains original styling in ${theme} mode`, async ({ page }) => {
    await page.addInitScript(value => localStorage.setItem("theme", value), theme);
    await page.goto("/en/about");
    await expect(page.locator("html")).toHaveClass(new RegExp(`\\b${theme}\\b`));
    const logo = page.locator(".store-header-logo");
    const image = logo.locator("img");
    await expect(image).toBeVisible();
    await expect(logo).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(logo).toHaveCSS("box-shadow", "none");
    await expect(image).toHaveCSS("filter", "none");
    await expect(image).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(image).toHaveCSS("opacity", "1");
    await expect(image).toHaveCSS("mix-blend-mode", "normal");
  });
}
