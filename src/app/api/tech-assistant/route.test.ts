import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getServerEnv: vi.fn(),
  getProducts: vi.fn(),
  getRuntimeStoreControlSettings: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/env", () => ({ getServerEnv: mocks.getServerEnv }));
vi.mock("@/lib/woocommerce/products", () => ({ getProducts: mocks.getProducts }));
vi.mock("@/lib/admin/store-control", () => ({ getRuntimeStoreControlSettings: mocks.getRuntimeStoreControlSettings }));

import { POST } from "@/app/api/tech-assistant/route";

const request = (question: string, image?: string) => new Request("http://localhost/api/tech-assistant", {
  method: "POST",
  headers: { "Content-Type": "application/json", "x-real-ip": crypto.randomUUID() },
  body: JSON.stringify({ question, locale: "en", history: [], image }),
});

beforeEach(() => {
  vi.restoreAllMocks();
  mocks.getServerEnv.mockReturnValue({ NEXT_PUBLIC_SITE_URL: "https://computechsleb.com" });
  mocks.getRuntimeStoreControlSettings.mockResolvedValue({ aiApiKey: "test-key", aiModel: "test/model" });
  mocks.getProducts.mockResolvedValue({ products: [] });
});

describe("Computechs technology assistant", () => {
  it("sends a technology image to the free vision router", async () => {
    const model = vi.fn().mockResolvedValue(Response.json({ choices: [{ message: { content: "This appears to be a laptop." } }] }));
    vi.stubGlobal("fetch", model);
    const response = await POST(request("", "data:image/png;base64,aGVsbG8="));
    const sent = JSON.parse(model.mock.calls[0][1].body as string);
    expect(response.status).toBe(200);
    expect(sent.model).toBe("openrouter/free");
    expect(sent.messages.at(-1).content).toEqual([
      { type: "text", text: "What technology item is shown in this image?" },
      { type: "image_url", image_url: { url: "data:image/png;base64,aGVsbG8=" } },
    ]);
  });

  it("tries a specific free vision model if the free router is unavailable", async () => {
    const model = vi.fn()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(Response.json({ choices: [{ message: { content: "This appears to be a laptop." } }] }));
    vi.stubGlobal("fetch", model);
    const response = await POST(request("Identify this laptop", "data:image/png;base64,aGVsbG8="));
    expect(response.status).toBe(200);
    expect(JSON.parse(model.mock.calls[0][1].body as string).model).toBe("openrouter/free");
    expect(JSON.parse(model.mock.calls[1][1].body as string).model).toBe("nvidia/nemotron-3.5-super-vl:free");
  });

  it("rejects unsupported image data", async () => {
    const response = await POST(request("Describe this", "data:image/svg+xml;base64,aGVsbG8="));
    expect(response.status).toBe(400);
  });
  it("answers a greeting without calling the model", async () => {
    const model = vi.fn();
    vi.stubGlobal("fetch", model);
    const response = await POST(request("hi"));
    expect(response.status).toBe(200);
    expect((await response.json()).answer).toContain("Hi!");
    expect(model).not.toHaveBeenCalled();
  });

  it("shows verified gaming laptop cards for a casual inventory question", async () => {
    mocks.getProducts.mockResolvedValue({ products: [
      { id: 7, name: "Acer Nitro Gaming Laptop", slug: "acer-nitro", formattedPrice: "$450.00", image: { src: "https://example.com/nitro.webp" }, isInStock: true, categories: [{ name: "Laptops" }] },
      { id: 8, name: "Gaming Mouse", slug: "gaming-mouse", formattedPrice: "$20.00", image: null, isInStock: true, categories: [{ name: "Accessories" }] },
    ] });
    const model = vi.fn();
    vi.stubGlobal("fetch", model);
    const response = await POST(request("what do you have gaming laptops"));
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.answer).toContain("matching products");
    expect(body.products).toHaveLength(1);
    expect(body.products[0].name).toBe("Acer Nitro Gaming Laptop");
    expect(mocks.getProducts).toHaveBeenCalledWith({ search: "gaming", perPage: 20 });
    expect(model).not.toHaveBeenCalled();
  });

  it("finds a T14 even when laptop is misspelled", async () => {
    mocks.getProducts.mockResolvedValue({ products: [
      { id: 14, name: "Used Laptop Lenovo Thinkpad T14 Gen", slug: "thinkpad-t14", formattedPrice: "$350.00", image: null, isInStock: true, categories: [{ name: "Laptops" }] },
    ] });
    const model = vi.fn();
    vi.stubGlobal("fetch", model);
    const response = await POST(request("i need latop t14"));
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.products[0].name).toContain("T14");
    expect(mocks.getProducts).toHaveBeenCalledWith({ search: "t14", perPage: 5 });
    expect(model).not.toHaveBeenCalled();
  });

  it("declines off-topic requests without calling the model", async () => {
    const model = vi.fn();
    vi.stubGlobal("fetch", model);
    const response = await POST(request("What is the weather tomorrow?"));
    expect(response.status).toBe(200);
    expect((await response.json()).answer).toContain("technology questions only");
    expect(model).not.toHaveBeenCalled();
  });

  it("sends verified catalog facts to OpenRouter and returns product links separately", async () => {
    mocks.getProducts.mockResolvedValue({ products: [{ id: 7, name: "Dell Laptop", slug: "dell-laptop", formattedPrice: "$450.00", image: { src: "https://example.com/laptop.webp" }, isInStock: true }] });
    const model = vi.fn().mockResolvedValue(Response.json({ choices: [{ message: { content: "A Dell laptop is one option for your budget." } }] }));
    vi.stubGlobal("fetch", model);
    const response = await POST(request("Which Dell laptop is suitable for university?"));
    const body = await response.json();
    const sent = JSON.parse(model.mock.calls[0][1].body as string);

    expect(response.status).toBe(200);
    expect(body.answer).toContain("Dell laptop");
    expect(body.products).toEqual([{ id: 7, name: "Dell Laptop", slug: "dell-laptop", price: "$450.00", image: "https://example.com/laptop.webp", inStock: true }]);
    expect(mocks.getProducts).toHaveBeenCalledWith({ search: "dell", perPage: 5 });
    expect(sent.messages[0].content).toContain("Never invent a product, price");
    expect(model.mock.calls[0][1].headers.Authorization).toBe("Bearer test-key");
  });

  it("accepts a follow-up after a long assistant reply", async () => {
    const model = vi.fn().mockResolvedValue(Response.json({ choices: [{ message: { content: "Yes, that model is suitable for classwork." } }] }));
    vi.stubGlobal("fetch", model);
    const response = await POST(new Request("http://localhost/api/tech-assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-real-ip": crypto.randomUUID() },
      body: JSON.stringify({ question: "Is it good for classes?", locale: "en", history: [
        { role: "user", content: "Tell me about Dell laptops" },
        { role: "assistant", content: "A".repeat(1200) },
      ] }),
    }));
    expect(response.status).toBe(200);
    expect(model).toHaveBeenCalledOnce();
  });

  it("asks the model for Lebanese Arabic in voice mode", async () => {
    const model = vi.fn().mockResolvedValue(Response.json({ choices: [{ message: { content: "إيه، هيدا اللابتوب مناسب للدراسة." } }] }));
    vi.stubGlobal("fetch", model);
    const response = await POST(new Request("http://localhost/api/tech-assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-real-ip": crypto.randomUUID() },
      body: JSON.stringify({ question: "Is this laptop good for university?", locale: "en", voiceMode: true, history: [] }),
    }));
    const sent = JSON.parse(model.mock.calls[0][1].body as string);
    expect(response.status).toBe(200);
    expect(sent.messages[0].content).toContain("Lebanese Arabic");
    expect(sent.messages[0].content).toContain("helpful woman in Lebanon");
    expect(sent.messages[0].content).toContain("Never use Egyptian or Gulf expressions");
  });

  it("keeps a voice greeting in Lebanese Arabic without calling the model", async () => {
    const model = vi.fn();
    vi.stubGlobal("fetch", model);
    const response = await POST(new Request("http://localhost/api/tech-assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-real-ip": crypto.randomUUID() },
      body: JSON.stringify({ question: "hi", locale: "en", voiceMode: true, history: [] }),
    }));
    expect(response.status).toBe(200);
    expect((await response.json()).answer).toContain("أهلا");
    expect(model).not.toHaveBeenCalled();
  });

  it("uses low reasoning effort for the selected free GLM model", async () => {
    mocks.getRuntimeStoreControlSettings.mockResolvedValue({ aiApiKey: "test-key", aiModel: "z-ai/glm-5.3:free" });
    const model = vi.fn().mockResolvedValue(Response.json({ choices: [{ message: { content: "16 GB RAM is a good starting point for gaming." } }] }));
    vi.stubGlobal("fetch", model);
    const response = await POST(request("How much RAM do I need for gaming?"));
    const sent = JSON.parse(model.mock.calls[0][1].body as string);
    expect(response.status).toBe(200);
    expect(sent.model).toBe("z-ai/glm-5.3:free");
    expect(sent.reasoning).toEqual({ effort: "low" });
    expect(sent.max_tokens).toBe(1000);
  });

  it("reports a model configuration failure without exposing credentials", async () => {
    const model = vi.fn().mockResolvedValue(new Response(null, { status: 404 }));
    vi.stubGlobal("fetch", model);
    const response = await POST(request("How much RAM do I need for gaming?"));
    const body = await response.json();
    expect(response.status).toBe(503);
    expect(body.providerStatus).toBe(404);
    expect(body.message).toContain("model needs attention");
    expect(JSON.stringify(body)).not.toContain("test-key");
  });

  it("uses another free model when GLM 5.3 is rate limited", async () => {
    mocks.getRuntimeStoreControlSettings.mockResolvedValue({ aiApiKey: "test-key", aiModel: "z-ai/glm-5.3:free" });
    const model = vi.fn()
      .mockResolvedValueOnce(new Response(null, { status: 429 }))
      .mockResolvedValueOnce(Response.json({ choices: [{ message: { content: "16 GB RAM is a useful starting point." } }] }));
    vi.stubGlobal("fetch", model);
    const response = await POST(request("How much RAM do I need for gaming?"));
    expect(response.status).toBe(200);
    expect((await response.json()).answer).toContain("16 GB");
    expect(JSON.parse(model.mock.calls[0][1].body as string).model).toBe("z-ai/glm-5.3:free");
    expect(JSON.parse(model.mock.calls[1][1].body as string).model).toBe("openrouter/free");
    expect(JSON.parse(model.mock.calls[1][1].body as string).reasoning).toBeUndefined();
    expect(JSON.parse(model.mock.calls[1][1].body as string).max_tokens).toBe(1600);
  });
});
