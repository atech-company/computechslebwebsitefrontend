import { test, expect } from "@playwright/test";

for (const width of [390, 768, 1440]) {
  test(`Christmas snow stays decorative and responsive at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.addInitScript(() => localStorage.setItem("computechs-christmas-theme", "on"));
    await page.goto("/en/about");
    const snow = page.locator(".christmas-site-snow");
    await expect(snow).toBeVisible();
    await expect(snow.locator("span")).toHaveCount(36);
    const visible = await snow.locator("span").evaluateAll((nodes) => nodes.filter((node) => getComputedStyle(node).display !== "none").map((node) => ({ left: parseFloat(getComputedStyle(node).left), background: getComputedStyle(node).backgroundColor, glyph: getComputedStyle(node, "::before").content })));
    expect(visible.length).toBe(width < 768 ? 18 : 36);
    expect(Math.max(...visible.map((item) => item.left))).toBeGreaterThan(width * .85);
    expect(visible.every((item) => item.background === "rgba(0, 0, 0, 0)")).toBe(true);
    expect(visible.every((item) => item.glyph.includes("❄"))).toBe(true);
    await expect(snow).toHaveCSS("pointer-events", "none");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(snow).toBeHidden();
  });
}
