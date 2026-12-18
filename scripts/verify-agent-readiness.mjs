import assert from "node:assert/strict";
const base = process.argv[2] || "https://computechsleb.com";
const url = (path) => new URL(path, base);
for (let i = 0; i < 40; i++) {
  try { if ((await fetch(url("/llms.txt"))).ok) break; } catch {}
  await new Promise((r) => setTimeout(r, 1000));
}
const get = async (path, headers = {}) => {
  const response = await fetch(url(path), { headers, signal: AbortSignal.timeout(45000) });
  assert.equal(response.status, 200, path);
  return response;
};
for (const path of ["/", "/en", "/ar"]) {
  const md = await get(path, { Accept: "text/markdown" });
  assert.match(md.headers.get("content-type") || "", /text\/markdown/i);
  assert.match(await md.text(), /\/(?:en|ar)\/shop/);
}
const html = await get("/en", { Accept: "text/html" });
const body = await html.text();
assert.match(body, /<head[\s\S]*?rel="canonical"[^>]*href="https:\/\/computechsleb\.com\/en"/i);
assert.match(body, /<title>/i);
assert.match(body, /name="description"/i);
const graphs = [...body.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)].flatMap((m) => {
  const doc = JSON.parse(m[1]); return doc["@graph"] || [doc];
});
const org = graphs.find((node) => node["@type"] === "Organization");
assert.ok(org?.name && org?.url && org?.logo && org?.email && org?.sameAs?.length);
for (const type of ["WebSite", "WebPage"]) assert.ok(graphs.some((n) => n["@type"] === type), type);
assert.match(body, /href="mailto:/);
assert.match(body, /\/terms-of-use\//);
assert.match(body, /\/en\/about/);
assert.match(body, /\/en\/contact/);
const robots = await (await get("/robots.txt")).text();
assert.match(robots, /Content-Signal:\s*search=yes,\s*ai-input=yes,\s*ai-train=no/i);
assert.match(await (await get("/llms.txt")).text(), /# Computechs/);
const card = await (await get("/.well-known/mcp/server-card.json")).json();
assert.equal(card.serverInfo.name, "computechs-catalog");
assert.ok(card.capabilities.tools && card.transport.endpoint.endsWith("/api/mcp"));
async function rpc(method, params = {}) {
  const res = await fetch(url("/api/mcp"), { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) });
  assert.equal(res.status, 200, method);
  const data = await res.json();
  assert.ok(data.result && !data.error, method);
  return data.result;
}
await rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "1" } });
await rpc("ping");
const tools = await rpc("tools/list");
assert.ok(tools.tools.some((t) => t.name === "search_catalog"));
await rpc("tools/call", { name: "get_store_info", arguments: {} });
await rpc("tools/call", { name: "search_catalog", arguments: { query: "laptop" } });
console.log("Agent HTTP smoke checks passed");
