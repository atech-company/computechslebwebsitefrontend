import "server-only";

type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string | Array<{ type: "text"; text: string } | { type: "image_url"; image_url: { url: string } }>;
};

type ChatOptions = {
  apiKey: string;
  model: string;
  messages: ChatMessage[];
  referer?: string;
  test?: boolean;
};

export async function requestOpenRouterChat({ apiKey, model, messages, referer, test = false }: ChatOptions) {
  async function send(selectedModel: string) {
    const glm53 = selectedModel.startsWith("z-ai/glm-5.3");
    return fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        ...(referer ? { "HTTP-Referer": referer } : {}),
        "X-OpenRouter-Title": "Computechs AI",
      },
      body: JSON.stringify({
        model: selectedModel,
        temperature: test ? 0 : 0.25,
        // The free router may pick a reasoning model. Allow room for its
        // internal reasoning before it produces a visible answer.
        max_tokens: glm53 ? 1000 : selectedModel === "openrouter/free" ? 1600 : test ? 100 : 400,
        ...(glm53 ? { reasoning: { effort: "low" } } : {}),
        messages,
      }),
      signal: AbortSignal.timeout(glm53 ? 60_000 : test ? 20_000 : 40_000),
      cache: "no-store",
    });
  }

  let response = await send(model);
  let usedFallback = false;
  if ((response.status === 429 || response.status === 503) && model.endsWith(":free")) {
    response = await send("openrouter/free");
    usedFallback = true;
  }
  return { response, usedFallback };
}
