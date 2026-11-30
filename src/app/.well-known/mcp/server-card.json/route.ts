const card = {
  $schema: "https://static.modelcontextprotocol.io/schemas/mcp-server-card/v1.json",
  version: "1.0",
  protocolVersion: "2025-06-18",
  serverInfo: {
    name: "computechs-catalog",
    title: "Computechs Catalog",
    version: "1.0.0",
  },
  description:
    "Read-only discovery and live catalog search for Computechs Technology, a Lebanon electronics retailer.",
  iconUrl: "https://computechsleb.com/favicon.ico",
  documentationUrl: "https://computechsleb.com/llms.txt",
  transport: {
    type: "streamable-http",
    endpoint: "https://computechsleb.com/api/mcp",
  },
  capabilities: {
    tools: { listChanged: false },
  },
  tools: ["get_store_info", "search_catalog"],
};

export const dynamic = "force-static";

export async function GET() {
  return Response.json(card, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET",
      "Access-Control-Allow-Headers": "Content-Type",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
