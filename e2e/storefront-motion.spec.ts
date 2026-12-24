import { expect, test } from "@playwright/test";

test("route motion keeps storefront content usable", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => localStorage.setItem("computechs-christmas-theme", "off"));
  await page.goto("/en/about", { waitUntil: "domcontentloaded" });
  const route = page.getByTestId("storefront-route");
  await expect(route).toBeVisible();
  await expect(route).toHaveCSS("animation-name", "store-route-enter");
  await expect(route).toHaveCSS("animation-duration", "0.18s");
  await expect(route.locator("h1").first()).toBeVisible();
  await page.getByRole("link", { name: "Computechs home" }).click();
  await expect(page).toHaveURL(/\/en\/?$/);
  await expect(route).toBeVisible();
});

test("reduced motion disables route and drawer animation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.setItem("computechs-christmas-theme", "off"));
  await page.goto("/en/about");
  const route = page.getByTestId("storefront-route");
  await expect(route).toHaveCSS("animation-name", "none");
  await page.locator(".store-sticky-header").getByRole("button", { name: /menu/i }).click();
  const drawer = page.getByRole("dialog").first();
  await expect(drawer).toBeVisible();
  await expect(drawer).toHaveCSS("animation-name", "none");
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
});

test("desktop product hover preserves transparent photo surface", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => localStorage.setItem("computechs-christmas-theme", "off"));
  await page.goto("/en/shop");
  const card = page.locator(".perf-product-card").first();
  const stage = card.locator(".catalog-stage");
  await expect(card).toBeVisible();
  await expect(stage).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await stage.hover();
  await expect(card).toHaveCSS("translate", "0px -2px");
  const image = stage.locator(".store-card-image").first();
  if (await image.count()) await expect(image).toHaveCSS("scale", "1.035");
  await expect(card.locator("canvas")).toHaveCount(0);
});
