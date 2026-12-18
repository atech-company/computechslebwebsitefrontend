"use client";

import { useEffect } from "react";

type WebMcpTool = {
  name: string;
  title: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations?: Record<string, boolean>;
  execute: (input: Record<string, unknown>) => Promise<unknown> | unknown;
};

type ModelContext = {
  registerTool: (
    tool: WebMcpTool,
    options?: { signal?: AbortSignal },
  ) => Promise<void> | void;
  waitForToolsUntil?: (promise: Promise<unknown>) => void;
};

export function WebMcpTools() {
  useEffect(() => {
    const documentContext = (document as Document & { modelContext?: ModelContext })
      .modelContext;
    const navigatorContext = (
      navigator as Navigator & { modelContext?: ModelContext }
    ).modelContext;
    const modelContext = documentContext || navigatorContext;
    if (!modelContext?.registerTool) return;

    const controller = new AbortController();
    const tools: WebMcpTool[] = [
      {
        name: "get_computechs_store_info",
        title: "Get Computechs store information",
        description:
          "Returns verified public information and important pages for Computechs Technology in Lebanon.",
        inputSchema: {
          type: "object",
          properties: {},
          additionalProperties: false,
        },
        annotations: { readOnlyHint: true, openWorldHint: false },
        execute: () => ({
          name: "Computechs Technology",
          country: "Lebanon",
          website: window.location.origin,
          shop: `${window.location.origin}/en/shop`,
          contact: `${window.location.origin}/en/contact`,
        }),
      },
      {
        name: "search_computechs_catalog",
        title: "Search the Computechs catalog",
        description:
          "Searches the live Computechs catalog by product name, brand, model, or category.",
        inputSchema: {
          type: "object",
          properties: {
            query: { type: "string", minLength: 2, maxLength: 80 },
          },
          required: ["query"],
          additionalProperties: false,
        },
        annotations: { readOnlyHint: true, openWorldHint: true },
        execute: async (input) => {
          const query = typeof input.query === "string" ? input.query.trim() : "";
          if (query.length < 2 || query.length > 80) {
            return { error: "query must contain 2 to 80 characters" };
          }
          try {
            const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal: controller.signal });
            if (!response.ok) return { error: "Catalog search is temporarily unavailable" };
            return await response.json();
          } catch {
            return { error: "Catalog search is temporarily unavailable" };
          }
        },
      },
    ];

    const registration = Promise.allSettled(
      tools.map((tool) =>
        Promise.resolve().then(() => modelContext.registerTool(tool, { signal: controller.signal })),
      ),
    );
    modelContext.waitForToolsUntil?.(registration);

    return () => controller.abort();
  }, []);

  return null;
}
