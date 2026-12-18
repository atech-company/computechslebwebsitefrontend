"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Music2, Snowflake, TreePine, VolumeX } from "lucide-react";
import { useLocale } from "next-intl";
import { cn } from "@/lib/utils";

const CHRISTMAS_THEME_KEY = "computechs-christmas-theme";
const SNOWFLAKES = [3, 8, 14, 20, 27, 34, 41, 48, 55, 62, 69, 76, 83, 89, 95];
const CHRISTMAS_LIGHTS = [
  "#ef4444",
  "#fbbf24",
  "#22c55e",
  "#38bdf8",
] as const;
const BEAT_SECONDS = 0.34;

const NOTES = {
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392,
} as const;

type NoteName = keyof typeof NOTES;
type MelodyNote = readonly [NoteName | null, number];

const JINGLE_BELLS_MELODY: readonly MelodyNote[] = [
  ["E4", 1],
  ["E4", 1],
  ["E4", 2],
  ["E4", 1],
  ["E4", 1],
  ["E4", 2],
  ["E4", 1],
  ["G4", 1],
  ["C4", 1.5],
  ["D4", 0.5],
  ["E4", 4],
  ["F4", 1],
  ["F4", 1],
  ["F4", 1.5],
  ["F4", 0.5],
  ["F4", 1],
  ["E4", 1],
  ["E4", 1],
  ["E4", 0.5],
  ["E4", 0.5],
  ["E4", 1],
  ["D4", 1],
  ["D4", 1],
  ["E4", 1],
  ["D4", 2],
  ["G4", 2],
  [null, 2],
] as const;

function isChristmasSeason() {
  const now = new Date();
  return now.getMonth() === 11 && now.getDate() <= 26;
}

function scheduleBell(
  context: AudioContext,
  frequency: number,
  start: number,
  duration: number,
) {
  const fundamental = context.createOscillator();
  const shimmer = context.createOscillator();
  const fundamentalGain = context.createGain();
  const shimmerGain = context.createGain();

  fundamental.type = "sine";
  fundamental.frequency.setValueAtTime(frequency, start);
  shimmer.type = "sine";
  shimmer.frequency.setValueAtTime(frequency * 2.01, start);

  fundamentalGain.gain.setValueAtTime(0.0001, start);
  fundamentalGain.gain.exponentialRampToValueAtTime(0.2, start + 0.02);
  fundamentalGain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  shimmerGain.gain.setValueAtTime(0.0001, start);
  shimmerGain.gain.exponentialRampToValueAtTime(0.06, start + 0.015);
  shimmerGain.gain.exponentialRampToValueAtTime(0.0001, start + duration * 0.7);

  fundamental.connect(fundamentalGain);
  shimmer.connect(shimmerGain);
  fundamentalGain.connect(context.destination);
  shimmerGain.connect(context.destination);
  fundamental.start(start);
  shimmer.start(start);
  fundamental.stop(start + duration + 0.04);
  shimmer.stop(start + duration + 0.04);
}

function scheduleJingleBells(context: AudioContext) {
  let cursor = context.currentTime + 0.08;

  for (const [note, beats] of JINGLE_BELLS_MELODY) {
    const noteLength = beats * BEAT_SECONDS;
    if (note) {
      scheduleBell(
        context,
        NOTES[note],
        cursor,
        Math.max(0.18, noteLength * 0.88),
      );
    }
    cursor += noteLength;
  }

  return Math.max(500, (cursor - context.currentTime + 0.45) * 1000);
}

export function ChristmasExperience() {
  const locale = useLocale();
  const isArabic = locale === "ar";
  const [themeOn, setThemeOn] = useState(false);
  const [preferenceReady, setPreferenceReady] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const melodyTimerRef = useRef<number | null>(null);

  const stopMusic = useCallback(() => {
    if (melodyTimerRef.current !== null) {
      window.clearTimeout(melodyTimerRef.current);
      melodyTimerRef.current = null;
    }
    const context = audioContextRef.current;
    audioContextRef.current = null;
    if (context) void context.close();
    setMusicOn(false);
  }, []);

  const startMusic = useCallback(async () => {
    if (audioContextRef.current) return;

    try {
      const context = new AudioContext();
      audioContextRef.current = context;
      await context.resume();

      const playPhrase = () => {
        if (audioContextRef.current !== context) return;
        const delay = scheduleJingleBells(context);
        melodyTimerRef.current = window.setTimeout(playPhrase, delay);
      };

      playPhrase();
      setMusicOn(true);
    } catch {
      const context = audioContextRef.current;
      audioContextRef.current = null;
      if (context) void context.close();
      setMusicOn(false);
    }
  }, []);

  const toggleTheme = useCallback(() => {
    if (themeOn) stopMusic();
    setThemeOn(!themeOn);
  }, [stopMusic, themeOn]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const saved = window.localStorage.getItem(CHRISTMAS_THEME_KEY);
      setThemeOn(saved === null ? isChristmasSeason() : saved === "on");
      setPreferenceReady(true);
    });

    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!preferenceReady) return;
    window.localStorage.setItem(CHRISTMAS_THEME_KEY, themeOn ? "on" : "off");
    document.documentElement.dataset.christmas = themeOn ? "on" : "off";
  }, [preferenceReady, themeOn]);

  useEffect(() => {
    return () => {
      stopMusic();
      delete document.documentElement.dataset.christmas;
    };
  }, [stopMusic]);

  return (
    <>
      <section
        className={cn("christmas-site-bar", themeOn && "is-active")}
        aria-label={isArabic ? "إعدادات عيد الميلاد" : "Christmas settings"}
      >
        <div className="site-container flex min-h-12 items-center justify-between gap-3">
          <div className="hidden items-center gap-2 text-sm font-semibold sm:flex">
            <Snowflake className="h-4 w-4" aria-hidden="true" />
            <span>
              {isArabic
                ? "عيد الميلاد في كمبيوتركس"
                : "Christmas at Computechs"}
            </span>
          </div>
          <div className="ms-auto flex items-center gap-2">
            <button
              type="button"
              className={cn("christmas-control", themeOn && "is-on")}
              aria-pressed={themeOn}
              onClick={toggleTheme}
            >
              <TreePine className="h-4 w-4" aria-hidden="true" />
              {themeOn
                ? isArabic
                  ? "الزينة تعمل"
                  : "Theme on"
                : isArabic
                  ? "الزينة متوقفة"
                  : "Theme off"}
            </button>
            <button
              type="button"
              className={cn("christmas-control", musicOn && "is-on")}
              aria-pressed={musicOn}
              disabled={!themeOn}
              title={
                !themeOn
                  ? isArabic
                    ? "شغّل الزينة أولاً"
                    : "Turn on the theme first"
                  : undefined
              }
              onClick={() => {
                if (musicOn) stopMusic();
                else void startMusic();
              }}
            >
              {musicOn ? (
                <Music2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              )}
              {musicOn
                ? isArabic
                  ? "Jingle Bells تعمل"
                  : "Jingle Bells on"
                : isArabic
                  ? "Jingle Bells متوقفة"
                  : "Jingle Bells off"}
            </button>
          </div>
        </div>

        {themeOn ? (
          <div className="christmas-site-lights" aria-hidden="true">
            {Array.from({ length: 20 }, (_, index) => (
              <span
                key={index}
                style={
                  {
                    "--bulb-color": CHRISTMAS_LIGHTS[index % CHRISTMAS_LIGHTS.length],
                    "--bulb-delay": `${(index % 7) * -0.24}s`,
                    "--bulb-drop": `${0.12 + (index % 3) * 0.12}rem`,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        ) : null}
      </section>

      {themeOn ? (
        <div className="christmas-site-snow" aria-hidden="true">
          {SNOWFLAKES.map((left, index) => (
            <span
              key={left}
              style={
                {
                  "--snow-left": `${left}%`,
                  "--snow-delay": `${-((index * 3.17) % 15)}s`,
                  "--snow-duration": `${12 + (index % 5) * 1.8}s`,
                  "--snow-size": `${12 + (index % 5) * 2}px`,
                  "--snow-drift": `${(index % 2 === 0 ? 1 : -1) * (14 + (index % 4) * 8)}px`,
                } as React.CSSProperties
              }
            >
              <Snowflake aria-hidden="true" strokeWidth={1.65} />
            </span>
          ))}
        </div>
      ) : null}

      {themeOn ? (
        <div className="christmas-santa-sky" aria-hidden="true">
          <div className="christmas-santa-flight">
            <div className="christmas-santa-glide">
              <Image
                src="/christmas/santa-sleigh-realistic.png"
                alt=""
                width={2172}
                height={724}
                sizes="(max-width: 767px) 82vw, (max-width: 1400px) 55vw, 770px"
                quality={85}
                draggable={false}
                className="h-auto w-full"
              />
            </div>
          </div>
        </div>
      ) : null}

      {themeOn ? (
        <div className="christmas-tree-decoration" aria-hidden="true">
          <span className="christmas-tree-glow" />
          <Image
            src="/christmas/christmas-tree-realistic.png"
            alt=""
            width={1024}
            height={1536}
            sizes="(max-width: 767px) 15vw, 8vw"
            className="relative h-auto w-full"
          />
        </div>
      ) : null}
    </>
  );
}
