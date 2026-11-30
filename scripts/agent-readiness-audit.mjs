import { chromium } from "playwright";

const base = process.argv[2] ?? "http://localhost:3100";
const get = (path, init) => fetch(`${base}${path}`, init);

const [robots, llms, markdown, homepage, card, initialize, tools] =
  await Promise.all([
    get("/robots.txt"),
    get("/llms.txt"),
    get("/en", { headers: { Accept: "text/markdown" } }),
    get("/en"),
    get("/.well-known/mcp/server-card.json"),
    get("/api/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {},
      }),
    }),
    get("/api/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 2,
        method: "tools/list",
        params: {},
      }),
    }),
  ]);

const [robotsText, llmsText, markdownText, homepageText, cardJson, initJson, toolsJson] =
  await Promise.all([
    robots.text(),
    llms.text(),
    markdown.text(),
    homepage.text(),
    card.json(),
    initialize.json(),
    tools.json(),
  ]);

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
await page.addInitScript(() => {
  const registered = [];
  globalThis.__registeredWebMcpTools = registered;
  Object.defineProperty(Document.prototype, "modelContext", {
    configurable: true,
    get() {
      return {
        registerTool(tool) {
          registered.push(tool.name);
          return Promise.resolve();
        },
        waitForToolsUntil() {},
      };
    },
  });
});
await page.goto(`${base}/en`, { waitUntil: "networkidle" });
const webMcpTools = await page.evaluate(() => globalThis.__registeredWebMcpTools);
await browser.close();

console.log(
  JSON.stringify(
    {
      robots: robots.status === 200 && robotsText.includes("Content-Signal: search=yes, ai-train=no"),
      llms: llms.status === 200 && llmsText.startsWith("# Computechs"),
      markdown:
        markdown.status === 200 &&
        markdown.headers.get("content-type")?.includes("text/markdown") &&
        markdownText.startsWith("# Computechs"),
      canonical: homepageText.includes('rel="canonical" href="https://computechsleb.com/en"'),
      jsonLd:
        homepageText.includes("application/ld+json") &&
        homepageText.includes('"@type":"Organization"') &&
        homepageText.includes('"sameAs"'),
      legalAndContact:
        homepageText.includes("terms-of-use") && homepageText.includes('href="tel:'),
      serverCard:
        card.status === 200 &&
        card.headers.get("access-control-allow-origin") === "*" &&
        cardJson.transport?.endpoint?.endsWith("/api/mcp"),
      mcp:
        initialize.status === 200 &&
        initJson.result?.serverInfo?.name === "computechs-catalog" &&
        tools.status === 200 &&
        toolsJson.result?.tools?.some((tool) => tool.name === "search_catalog"),
      webMcpTools,
    },
    null,
    2,
  ),
);
