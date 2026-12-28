import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getServerEnv: vi.fn(),
  adminDatabaseConfigured: vi.fn(),
  getAdminDb: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/env", () => ({ getServerEnv: mocks.getServerEnv }));
vi.mock("@/lib/admin/db", () => ({ adminDatabaseConfigured: mocks.adminDatabaseConfigured, ensureAdminSchema: vi.fn(), getAdminDb: mocks.getAdminDb }));

import { getStoreControlAdminView, getStoreControlSettings, saveStoreControlSettings, testAiConnection } from "@/lib/admin/store-control";

beforeEach(() => {
  vi.unstubAllGlobals();
  mocks.adminDatabaseConfigured.mockReturnValue(false);
  mocks.getServerEnv.mockReturnValue({
    CATALOG_SOURCE: "woocommerce", CATALOG_CACHE_SECONDS: 60,
    WOOCOMMERCE_URL: "https://store.example.com", WC_CONSUMER_KEY: "", WC_CONSUMER_SECRET: "",
    WORDPRESS_MEDIA_USERNAME: "", WORDPRESS_MEDIA_APPLICATION_PASSWORD: "",
    SHOPIFY_STORE_DOMAIN: "", SHOPIFY_ADMIN_ACCESS_TOKEN: "", SHOPIFY_STOREFRONT_ACCESS_TOKEN: "", SHOPIFY_API_VERSION: "2026-07",
    OPENROUTER_API_KEY: "private-test-key", OPENROUTER_MODEL: "test/model", ADMIN_DATABASE_URL: "", ADMIN_SESSION_SECRET: "test-session-secret-long-enough-for-encryption",
  });
});

describe("admin AI connection settings", () => {
  it("returns only the key status, never the key itself", async () => {
    const view = await getStoreControlAdminView();
    expect(view.secrets.aiApiKey).toBe(true);
    expect(view.aiModel).toBe("test/model");
    expect(JSON.stringify(view)).not.toContain("private-test-key");
  });

  it("reports a rejected OpenRouter key without returning it", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 401 })));
    const result = await testAiConnection();
    expect(result.ok).toBe(false);
    expect(result.detail).toContain("new standard API key");
    expect(JSON.stringify(result)).not.toContain("private-test-key");
  });

  it("checks a real model request after validating the key", async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 404 }));
    vi.stubGlobal("fetch", fetcher);
    const result = await testAiConnection();
    expect(result.ok).toBe(false);
    expect(result.detail).toContain("test/model");
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(JSON.parse(fetcher.mock.calls[1][1].body as string).model).toBe("test/model");
    expect(JSON.stringify(result)).not.toContain("private-test-key");
  });

  it("reports exhausted free quota before making a model request", async () => {
    mocks.getServerEnv.mockReturnValue({ ...mocks.getServerEnv(), OPENROUTER_MODEL: "z-ai/glm-5.3:free" });
    const fetcher = vi.fn().mockResolvedValue(Response.json({ data: { free_model_daily_requests: { used: 50, limit: 50, remaining: 0 } } }));
    vi.stubGlobal("fetch", fetcher);
    const result = await testAiConnection();
    expect(result.ok).toBe(false);
    expect(result.detail).toContain("50 of 50");
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("reports when a free fallback answers the model test", async () => {
    mocks.getServerEnv.mockReturnValue({ ...mocks.getServerEnv(), OPENROUTER_MODEL: "z-ai/glm-5.3:free" });
    const fetcher = vi.fn()
      .mockResolvedValueOnce(Response.json({ data: { free_model_daily_requests: { used: 0, limit: 50, remaining: 50 } } }))
      .mockResolvedValueOnce(new Response(null, { status: 429 }))
      .mockResolvedValueOnce(Response.json({ choices: [{ message: { content: "OK" } }] }));
    vi.stubGlobal("fetch", fetcher);
    const result = await testAiConnection();
    expect(result.ok).toBe(true);
    expect(result.detail).toContain("another free OpenRouter model");
    expect(JSON.parse(fetcher.mock.calls[2][1].body as string).model).toBe("openrouter/free");
  });

  it("encrypts an admin key and allows clearing it even with an environment fallback", async () => {
    let saved = "";
    mocks.adminDatabaseConfigured.mockReturnValue(true);
    mocks.getAdminDb.mockReturnValue({
      query: vi.fn(async () => [[...(saved ? [{ settings_json: saved }] : [])]]),
      execute: vi.fn(async (_sql: string, values: [string, number]) => { saved = values[0]; return []; }),
    });
    const initial = await getStoreControlSettings();
    await saveStoreControlSettings({ ...initial, aiApiKey: "new-private-key" }, 1);
    expect(saved).not.toContain("new-private-key");
    expect((await getStoreControlSettings()).aiApiKey).toBe("new-private-key");
    await saveStoreControlSettings({ ...initial, aiApiKey: "" }, 1, { clearAiApiKey: true });
    expect((await getStoreControlSettings()).aiApiKey).toBe("");
    expect((await getStoreControlAdminView()).secrets.aiApiKey).toBe(false);
  });
});
