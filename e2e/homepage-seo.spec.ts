import { expect, test } from "@playwright/test";
import sponsor from "../content/sponsor-popup.json";

const homepages = [
  { locale: "en", heading: "Computer Store in Lebanon", brand: "Computechs" },
  { locale: "ar", heading: "متجر كمبيوتر في لبنان", brand: "كمبيوتركس" },
];

for (const { locale, heading, brand } of homepages) {
  test(`the ${locale} homepage identifies the store independently of campaigns`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript((id) => {
      localStorage.setItem("computechs-christmas-theme", "off");
      localStorage.setItem(`computechs-sponsor:${id}`, String(Date.now()));
    }, sponsor.id);
    await page.goto(`/${locale}`);

    const title = `${heading} | ${brand}`;
    await expect(page).toHaveTitle(title);
    const h1 = page.locator("main h1");
    await expect(h1).toHaveCount(1);
    await expect(h1).toHaveText(heading);
    await expect(h1).toBeInViewport();
    await expect(page.locator('[aria-roledescription="carousel"] h1')).toHaveCount(0);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", title);
    await expect(page.locator('meta[name="twitter:title"]')).toHaveAttribute("content", title);
    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    expect(canonical).toMatch(new RegExp(`/${locale}$`));
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", canonical!);
    for (const language of ["en", "ar", "x-default"]) {
      const target = language === "ar" ? "ar" : "en";
      await expect(page.locator(`link[hreflang="${language}"]`)).toHaveAttribute(
        "href", new URL(`/${target}`, canonical!).href,
      );
    }

    const graph = JSON.parse(await page.locator('main script[type="application/ld+json"]').first().innerText());
    expect(graph["@graph"]).toEqual(expect.arrayContaining([
      expect.objectContaining({ "@type": "OnlineStore", areaServed: { "@type": "Country", name: "Lebanon" } }),
      expect.objectContaining({ "@type": "WebPage", url: canonical, name: heading, inLanguage: locale }),
    ]));
    await expect(page.locator(`main a[href="/${locale}/contact"]`).first()).toBeAttached();
  });
}
