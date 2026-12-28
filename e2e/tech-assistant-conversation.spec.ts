import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  const closeAd = page.getByRole("button", { name: "Close advertisement" });
  await page.addLocatorHandler(closeAd, async () => {
    await closeAd.click();
    await expect(closeAd).toBeHidden();
  });
});

test("long conversations scroll inside the assistant without growing the page", async ({ page }) => {
  await page.route("**/api/tech-assistant", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ answer: "A useful technology answer. ".repeat(12), products: [] }) });
  });
  await page.goto("/en/ai");
  await page.waitForTimeout(750);
  const panel = page.getByRole("region", { name: "Tech assistant conversation" });
  const history = page.getByLabel("Conversation history");
  const initialHeight = await panel.evaluate((element) => element.getBoundingClientRect().height);
  for (let index = 0; index < 8; index += 1) {
    const input = page.getByLabel("Ask a technology question…");
    await input.click();
    await input.pressSequentially(`Is laptop option ${index} good?`, { delay: 2 });
    await expect(page.getByRole("button", { name: "Send question" })).toBeEnabled();
    await page.getByRole("button", { name: "Send question" }).click();
    await expect(history.getByText("A useful technology answer.", { exact: false })).toHaveCount(index + 1);
  }
  const finalHeight = await panel.evaluate((element) => element.getBoundingClientRect().height);
  const dimensions = await history.evaluate((element) => ({ scroll: element.scrollHeight, client: element.clientHeight }));
  expect(Math.abs(finalHeight - initialHeight)).toBeLessThan(2);
  expect(dimensions.scroll).toBeGreaterThan(dimensions.client);
});

test("voice mode listens, answers, and resumes listening", async ({ page }) => {
  await page.addInitScript(() => {
    let starts = 0;
    class FakeRecognition {
      lang = "";
      continuous = false;
      interimResults = false;
      onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null = null;
      onerror: ((event: { error: string }) => void) | null = null;
      onend: (() => void) | null = null;
      start() {
        starts += 1;
        (window as typeof window & { voiceInputLanguage: string }).voiceInputLanguage = this.lang;
        if (starts === 1) setTimeout(() => this.onresult?.({ results: [[{ transcript: "Is a laptop good for studying?" }]] }), 50);
        (window as typeof window & { voiceStarts: () => number }).voiceStarts = () => starts;
      }
      stop() { this.onend?.(); }
    }
    Object.defineProperty(window, "SpeechRecognition", { configurable: true, value: FakeRecognition });
    Object.defineProperty(window, "SpeechSynthesisUtterance", { configurable: true, value: class {
      lang = "";
      rate = 1;
      onend: ((event: Event) => void) | null = null;
      onerror: ((event: Event) => void) | null = null;
      constructor(public text: string) {}
    } });
    Object.defineProperty(window, "speechSynthesis", { configurable: true, value: {
      cancel() {},
      getVoices() { return [{ name: "Microsoft Layla Neural", lang: "ar-LB" }]; },
      speak(utterance: SpeechSynthesisUtterance) {
        (window as typeof window & { voiceOutputLanguage: string; voiceOutputName: string }).voiceOutputLanguage = utterance.lang;
        (window as typeof window & { voiceOutputName: string }).voiceOutputName = utterance.voice?.name || "";
        setTimeout(() => utterance.onend?.(new Event("end") as SpeechSynthesisEvent), 50);
      },
    } });
  });
  let voiceRequest = false;
  await page.route("**/api/tech-assistant", async (route) => {
    voiceRequest = JSON.parse(route.request().postData() || "{}").voiceMode === true;
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ answer: "إيه، هيدا اللابتوب مناسب للدراسة.", products: [] }) });
  });
  await page.goto("/en/ai");
  await page.getByRole("button", { name: "Ask by voice" }).click();
  await expect(page.getByRole("dialog", { name: "Lebanese voice conversation" })).toBeVisible();
  await expect.poll(() => page.evaluate(() => (window as typeof window & { voiceStarts: () => number }).voiceStarts?.())).toBeGreaterThan(1);
  expect(voiceRequest).toBe(true);
  expect(await page.evaluate(() => (window as typeof window & { voiceInputLanguage: string }).voiceInputLanguage)).toBe("ar-LB");
  expect(await page.evaluate(() => (window as typeof window & { voiceOutputLanguage: string }).voiceOutputLanguage)).toBe("ar-LB");
  expect(await page.evaluate(() => (window as typeof window & { voiceOutputName: string }).voiceOutputName)).toContain("Layla");
  await page.getByRole("button", { name: "End voice conversation" }).click();
  await expect(page.getByRole("dialog", { name: "Lebanese voice conversation" })).toHaveCount(0);
  await expect(page.getByLabel("Conversation history").getByText("إيه، هيدا اللابتوب مناسب للدراسة.")).toBeVisible();
});

test("a failed answer keeps the question ready to retry", async ({ page }) => {
  let attempts = 0;
  await page.route("**/api/tech-assistant", async (route) => {
    attempts += 1;
    await route.fulfill({
      status: attempts === 1 ? 503 : 200,
      contentType: "application/json",
      body: attempts === 1 ? JSON.stringify({ message: "The assistant is busy." }) : JSON.stringify({ answer: "16 GB is a useful starting point.", products: [] }),
    });
  });
  await page.goto("/en/ai");
  const input = page.getByLabel("Ask a technology question…");
  await input.click();
  await input.pressSequentially("How much RAM for gaming?", { delay: 2 });
  await page.getByRole("button", { name: "Send question" }).click();
  await expect(page.getByRole("region", { name: "Tech assistant conversation" }).getByRole("alert")).toContainText("The assistant is busy.");
  await expect(input).toHaveValue("How much RAM for gaming?");
  await page.getByRole("button", { name: "Send question" }).click();
  await expect(page.getByLabel("Conversation history").getByText("16 GB is a useful starting point.")).toBeVisible();
  expect(attempts).toBe(2);
});
