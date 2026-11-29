import { chromium } from "playwright";

const target = process.argv[2] ?? "http://localhost:3100/en";
const widths = [360, 390, 768, 1024, 1280, 1440, 1920, 2560];
const browser = await chromium.launch({ headless: true });
const results = [];

for (const width of widths) {
  const context = await browser.newContext({
    viewport: { width, height: width < 768 ? 844 : 900 },
    deviceScaleFactor: width < 768 ? 2 : 1,
    isMobile: width < 768,
    hasTouch: width < 768,
  });
  const page = await context.newPage();
  const errors = [];
  const failedResources = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    if (response.status() >= 400) failedResources.push(`${response.status()} ${response.url()}`);
  });
  await page.goto(target, { waitUntil: "networkidle", timeout: 60_000 });
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(150);
  results.push(
    await page.evaluate(
      ({ width, errors, failedResources }) => ({
        width,
        horizontalOverflow:
          document.documentElement.scrollWidth > document.documentElement.clientWidth,
        viewportWidth: document.documentElement.clientWidth,
        documentWidth: document.documentElement.scrollWidth,
        productColumns: (() => {
          const card = document.querySelector(".perf-product-card");
          const grid = card?.parentElement;
          return grid ? getComputedStyle(grid).gridTemplateColumns.split(" ").length : 0;
        })(),
        consoleErrors: [...new Set(errors)],
        failedResources: [...new Set(failedResources)],
      }),
      { width, errors, failedResources },
    ),
  );
  await context.close();
}

console.log(JSON.stringify(results, null, 2));
await browser.close();
