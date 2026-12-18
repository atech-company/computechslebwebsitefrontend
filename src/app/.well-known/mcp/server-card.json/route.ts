const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "public, max-age=3600",
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

export async function GET() {
  const origin = "https://computechsleb.com";
  return Response.json(
    {
      $schema:
        "https://static.modelcontextprotocol.io/schemas/mcp-server-card/v1.json",
      version: "1.0",
      protocolVersion: "2025-06-18",
      serverInfo: {
        name: "computechs-catalog",
        title: "Computechs Catalog",
        version: "1.0.0",
      },
      description:
        "Read-only public product catalog and store information for Computechs Technology in Lebanon.",
      documentationUrl: `${origin}/llms.txt`,
      transport: {
        type: "streamable-http",
        endpoint: `${origin}/api/mcp`,
      },
      capabilities: {
        tools: { listChanged: false },
      },
      authentication: { required: false, schemes: [] },
      tools: ["dynamic"],
      instructions: "Read-only catalog tools. Check current product availability before ordering.",
    },
    { headers: corsHeaders },
  );
}
