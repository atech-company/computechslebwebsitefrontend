import { describe, expect, it } from "vitest";
import { preferredLebaneseVoice } from "@/lib/ai/lebanese-voice";

describe("Lebanese speech voice preference", () => {
  it("chooses a Lebanese female voice first", () => {
    const voices = [
      { name: "Hassan", lang: "ar-LB" },
      { name: "Salma", lang: "ar-SA" },
      { name: "Microsoft Layla Neural", lang: "ar-LB" },
    ];
    expect(preferredLebaneseVoice(voices)).toBe(voices[2]);
  });

  it("prefers a female Arabic voice over a male Lebanese voice", () => {
    const voices = [{ name: "Hassan", lang: "ar-LB" }, { name: "Salma", lang: "ar-SA" }];
    expect(preferredLebaneseVoice(voices)).toBe(voices[1]);
  });

  it("does not select an English voice for Arabic speech", () => {
    expect(preferredLebaneseVoice([{ name: "Samantha", lang: "en-US" }])).toBeNull();
  });
});
