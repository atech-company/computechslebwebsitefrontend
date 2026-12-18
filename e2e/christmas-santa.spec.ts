import { test, expect } from "@playwright/test";

for (const width of [390, 1440]) {
  test(`Santa flies naturally without obstructing controls at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.addInitScript(() => localStorage.setItem("computechs-christmas-theme", "on"));
    await page.goto("/en/about");
    const sky = page.locator(".christmas-santa-sky");
    const flight = sky.locator(".christmas-santa-flight");
    const artwork = flight.locator("img");
    await expect(sky).toBeVisible();
    await expect(sky).toHaveCSS("pointer-events", "none");
    await expect(sky).toHaveCSS("overflow", "hidden");
    await expect(flight).toHaveCSS("animation-duration", "30s");
    await expect(flight.locator(".christmas-santa-glide")).toHaveCSS("animation-name", "christmas-santa-glide");
    expect(await flight.evaluate((el) => el.clientWidth)).toBeGreaterThanOrEqual(width < 768 ? 300 : 700);
    await expect.poll(() => artwork.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    // Inspect the midpoint and the offscreen pause without waiting for the full cycle.
    await flight.evaluate((el) => { const a = el.getAnimations()[0]; a.pause(); a.currentTime = 8700; });
    const middle = await flight.boundingBox();
    expect(middle!.x).toBeGreaterThan(0);
    expect(middle!.x + middle!.width).toBeLessThan(width + 2);
    await flight.evaluate((el) => { const a = el.getAnimations()[0]; a.currentTime = 21000; });
    await expect(flight).toHaveCSS("opacity", "0");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(sky).toBeHidden();
  });
}
