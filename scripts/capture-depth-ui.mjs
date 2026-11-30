import { chromium } from "playwright";

const browser = await chromium.launch({ headless: true });
const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await desktop.goto("http://localhost:3100/en", { waitUntil: "networkidle" });
await desktop.screenshot({ path: ".artifacts/storefront-depth-desktop.png", fullPage: false });
await desktop.goto("http://localhost:3100/en/category/graphic-card?view=5", {
  waitUntil: "networkidle",
});
await desktop.screenshot({ path: ".artifacts/product-grid-five-actions.png", fullPage: false });

const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
await mobile.goto("http://localhost:3100/en", { waitUntil: "networkidle" });
await mobile.screenshot({ path: ".artifacts/storefront-hero-mobile.png", fullPage: false });
await mobile.getByRole("button", { name: /menu/i }).click();
await mobile.getByRole("dialog").waitFor({ state: "visible" });
await mobile.screenshot({ path: ".artifacts/storefront-depth-mobile.png", fullPage: false });

await browser.close();
