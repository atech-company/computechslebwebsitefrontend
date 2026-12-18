import { searchSuggestions } from "@/lib/woocommerce/products";

type JsonRpcRequest = {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
};

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, MCP-Protocol-Version",
};

function rpc(id: JsonRpcRequest["id"], result: unknown, status = 200) {
  return Response.json(
    { jsonrpc: "2.0", id: id ?? null, result },
    { status, headers: corsHeaders },
  );
}

function rpcError(
  id: JsonRpcRequest["id"],
  code: number,
  message: string,
  status = 400,
) {
  return Response.json(
    { jsonrpc: "2.0", id: id ?? null, error: { code, message } },
    { status, headers: corsHeaders },
  );
}

const tools = [
  {
    name: "get_store_info",
    title: "Get Computechs store information",
    description:
      "Returns verified public information and key URLs for Computechs Technology in Lebanon.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "search_catalog",
    title: "Search the Computechs catalog",
    description:
      "Searches the live Computechs WooCommerce catalog for products and categories.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", minLength: 2, maxLength: 80 },
      },
      required: ["query"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
];

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

export async function POST(request: Request) {
  let body: JsonRpcRequest;
  try {
    body = (await request.json()) as JsonRpcRequest;
  } catch {
    return rpcError(null, -32700, "Parse error");
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return rpcError(null, -32600, "Invalid Request");
  }
  if (body.jsonrpc !== "2.0" || typeof body.method !== "string") {
    return rpcError(body.id, -32600, "Invalid Request");
  }

  if (body.method === "initialize") {
    return rpc(body.id, {
      protocolVersion: "2025-06-18",
      capabilities: { tools: { listChanged: false } },
      serverInfo: {
        name: "computechs-catalog",
        title: "Computechs Catalog",
        version: "1.0.0",
      },
      instructions:
        "Use read-only tools to identify Computechs and search its live product catalog.",
    });
  }

  if (body.method.startsWith("notifications/") && body.id === undefined) {
    return new Response(null, { status: 202, headers: corsHeaders });
  }

  if (body.method === "ping") return rpc(body.id, {});

  if (body.method === "tools/list") {
    return rpc(body.id, { tools });
  }

  if (body.method === "tools/call") {
    const name = body.params?.name;
    const args = (body.params?.arguments || {}) as Record<string, unknown>;

    if (name === "get_store_info") {
      return rpc(body.id, {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              name: "Computechs Technology",
              url: "https://computechsleb.com",
              country: "Lebanon",
              catalog: "https://computechsleb.com/en/shop",
              contact: "https://computechsleb.com/en/contact",
            }),
          },
        ],
      });
    }

    if (name === "search_catalog") {
      const query = typeof args.query === "string" ? args.query.trim() : "";
      if (query.length < 2 || query.length > 80) {
        return rpcError(body.id, -32602, "query must contain 2 to 80 characters");
      }
      try {
        const result = await searchSuggestions(query, 8);
        return rpc(body.id, {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                products: result.products.map((product) => ({
                  id: product.id,
                  name: product.name,
                  url: `https://computechsleb.com/en/product/${product.slug}`,
                  price: product.formattedPrice,
                  inStock: product.isInStock,
                  brand: product.brands[0]?.name || null,
                })),
                categories: result.categories.map((category) => ({
                  name: category.name,
                  url: `https://computechsleb.com/en/category/${category.slug}`,
                })),
              }),
            },
          ],
        });
      } catch {
        return rpcError(body.id, -32603, "Catalog search is temporarily unavailable", 503);
      }
    }

    return rpcError(body.id, -32601, "Tool not found", 404);
  }

  return rpcError(body.id, -32601, "Method not found", 404);
}
