"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowUp, Bot, ImagePlus, LoaderCircle, Mic, MicOff, RotateCcw, Sparkles, Volume2, VolumeX, X } from "lucide-react";
import { Link } from "@/i18n/navigation";

type ProductSuggestion = { id: number; name: string; slug: string; price: string; image: string | null; inStock: boolean };
type Message = { id: string; role: "user" | "assistant"; text: string; image?: string; products?: ProductSuggestion[] };

type BrowserRecognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

async function prepareImage(file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Choose a JPG, PNG, or WebP image.");
  if (file.size > 8_000_000) throw new Error("Choose an image smaller than 8 MB.");
  const url = URL.createObjectURL(file);
  try {
    const source = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new window.Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("Could not read this image."));
      element.src = url;
    });
    const scale = Math.min(1, 1024 / Math.max(source.naturalWidth, source.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(source.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(source.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not prepare this image.");
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL("image/webp", 0.8);
    if (data.length > 2_000_000) throw new Error("This image is too detailed. Choose a smaller image.");
    return data;
  } finally {
    URL.revokeObjectURL(url);
  }
}

const copy = {
  en: {
    welcome: "Hi! I can help with laptops, desktops, components, and Computechs products. What would you like to know?",
    prompts: ["Which laptop is good for university?", "How much RAM do I need for gaming?", "Laptop or desktop for video editing?"],
    placeholder: "Ask a technology question…",
    send: "Send question",
    reset: "New conversation",
    thinking: "Finding a helpful answer…",
    error: "The assistant could not answer right now. Please try again.",
    stock: "In stock",
    outOfStock: "Check availability",
    matches: "Products to explore",
    limit: "Questions about technology and Computechs products only · 500 characters max",
    attach: "Attach a product photo",
    removeImage: "Remove photo",
    voice: "Ask by voice",
    stopVoice: "Stop listening",
    voiceRepliesOn: "Turn off spoken answers",
    voiceRepliesOff: "Turn on spoken answers",
    listening: "Listening… speak your question",
    voiceUnavailable: "Voice input is not supported in this browser. You can still type your question.",
  },
  ar: {
    welcome: "مرحباً! يمكنني مساعدتك في اللابتوبات والكمبيوتر المكتبي والقطع ومنتجات كمبيوتركس. ماذا تريد أن تعرف؟",
    prompts: ["أي لابتوب مناسب للجامعة؟", "كم أحتاج من RAM للألعاب؟", "لابتوب أم كمبيوتر مكتبي للمونتاج؟"],
    placeholder: "اسأل سؤالاً تقنياً…",
    send: "إرسال السؤال",
    reset: "محادثة جديدة",
    thinking: "أبحث عن إجابة مفيدة…",
    error: "تعذر الرد الآن. حاول مرة أخرى.",
    stock: "متوفر",
    outOfStock: "تحقق من التوفر",
    matches: "منتجات مقترحة",
    limit: "أسئلة التقنية ومنتجات كمبيوتركس فقط · ٥٠٠ حرف كحد أقصى",
    attach: "أرفق صورة منتج",
    removeImage: "إزالة الصورة",
    voice: "اسأل بصوتك",
    stopVoice: "إيقاف الاستماع",
    voiceRepliesOn: "إيقاف الردود الصوتية",
    voiceRepliesOff: "تشغيل الردود الصوتية",
    listening: "أستمع إليك… اطرح سؤالك",
    voiceUnavailable: "الإدخال الصوتي غير مدعوم في هذا المتصفح. يمكنك كتابة سؤالك.",
  },
};

export function TechAssistant({ locale }: { locale: "en" | "ar" }) {
  const t = copy[locale];
  const [messages, setMessages] = useState<Message[]>([{ id: "welcome", role: "assistant", text: t.welcome }]);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [imageData, setImageData] = useState<string | null>(null);
  const [imageBusy, setImageBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceReplies, setVoiceReplies] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<BrowserRecognition | null>(null);

  useEffect(() => () => {
    recognitionRef.current?.stop();
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
  }, []);

  function speak(text: string) {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = locale === "ar" ? "ar-LB" : "en-US";
    utterance.rate = 1;
    window.speechSynthesis.speak(utterance);
  }

  async function ask(text: string, speakReply = false) {
    const clean = text.trim();
    const attachedImage = imageData;
    if ((!clean && !attachedImage) || busy || imageBusy) return;
    const previous = messages.filter((message) => message.id !== "welcome").slice(-6).map(({ role, text: content }) => ({ role, content }));
    setQuestion("");
    setImageData(null);
    setError("");
    setBusy(true);
    setMessages((current) => [...current, { id: crypto.randomUUID(), role: "user", text: clean || (locale === "ar" ? "ما هذه الصورة؟" : "What is in this image?"), image: attachedImage || undefined }]);
    try {
      const response = await fetch("/api/tech-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: clean, image: attachedImage || undefined, locale, history: previous }),
      });
      const data = await response.json() as { answer?: string; products?: ProductSuggestion[]; message?: string };
      if (!response.ok || !data.answer) throw new Error(data.message || t.error);
      setMessages((current) => [...current, { id: crypto.randomUUID(), role: "assistant", text: data.answer!, products: data.products }]);
      if (speakReply || voiceReplies) speak(data.answer);
      requestAnimationFrame(() => endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t.error);
    } finally {
      setBusy(false);
    }
  }

  async function selectImage(file?: File) {
    if (!file) return;
    setImageBusy(true);
    setError("");
    try { setImageData(await prepareImage(file)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : t.error); }
    finally { setImageBusy(false); }
  }

  function toggleListening() {
    if (listening) { recognitionRef.current?.stop(); setListening(false); return; }
    const browser = window as Window & { SpeechRecognition?: new () => BrowserRecognition; webkitSpeechRecognition?: new () => BrowserRecognition };
    const Recognition = browser.SpeechRecognition || browser.webkitSpeechRecognition;
    if (!Recognition) { setError(t.voiceUnavailable); return; }
    window.speechSynthesis?.cancel();
    const recognition = new Recognition();
    recognition.lang = locale === "ar" ? "ar-LB" : "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results).map((result) => result[0]?.transcript || "").join(" ").trim();
      if (transcript) { setQuestion(transcript); setVoiceReplies(true); void ask(transcript, true); }
    };
    recognition.onerror = (event) => { setListening(false); setError(event.error === "not-allowed" ? "Microphone permission was denied." : "Could not hear your question. Please try again."); };
    recognition.onend = () => { setListening(false); recognitionRef.current = null; };
    recognitionRef.current = recognition;
    setError("");
    try { recognition.start(); setListening(true); }
    catch { setListening(false); setError(t.voiceUnavailable); }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void ask(question);
  }

  return (
    <section className="ai-glass-panel flex min-h-[420px] min-w-0 flex-col overflow-hidden rounded-[1.5rem] sm:min-h-[580px]" aria-label={locale === "ar" ? "محادثة المساعد التقني" : "Tech assistant conversation"}>
      <div className="flex items-center justify-between gap-3 border-b border-white/15 bg-white/5 px-4 py-3.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-cyan-200/20 bg-cyan-300/10 text-cyan-200"><Bot className="h-5 w-5" /></span><div><h2 className="text-sm font-semibold text-white">Computechs AI</h2><p className="text-xs text-blue-200">{locale === "ar" ? "مساعدك للتقنية" : "Your technology guide"}</p></div></div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => { setVoiceReplies((value) => !value); window.speechSynthesis?.cancel(); }} className="grid h-10 w-10 place-items-center rounded-xl border border-white/20 bg-white/10 text-blue-100 transition-colors hover:bg-white/20" aria-label={voiceReplies ? t.voiceRepliesOn : t.voiceRepliesOff} aria-pressed={voiceReplies}>{voiceReplies ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}</button>
          <button type="button" disabled={busy} onClick={() => { recognitionRef.current?.stop(); window.speechSynthesis?.cancel(); setMessages([{ id: "welcome", role: "assistant", text: t.welcome }]); setQuestion(""); setImageData(null); setError(""); }} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 text-xs font-medium text-blue-100 transition-colors hover:bg-white/20 hover:text-white disabled:opacity-50" aria-label={t.reset}><RotateCcw className="h-3.5 w-3.5" /><span className="hidden sm:inline">{t.reset}</span></button>
        </div>
      </div>
      <div className="flex-1 space-y-4 px-4 py-5 sm:px-5" aria-live="polite" aria-relevant="additions text">
        {messages.map((message) => <div key={message.id} className={message.role === "user" ? "ms-auto max-w-[88%]" : "max-w-[95%]"}>
          <div className={message.role === "user" ? "rounded-2xl rounded-se-sm border border-blue-300/30 bg-gradient-to-br from-blue-500/90 to-blue-700/80 px-4 py-3 text-sm leading-6 text-white shadow-[0_8px_24px_rgba(9,32,93,.2)]" : "rounded-2xl rounded-ss-sm border border-white/15 bg-white/10 px-4 py-3 text-sm leading-6 text-blue-50 shadow-[inset_0_1px_0_rgba(255,255,255,.08)]"}>
            {message.image ? <Image src={message.image} alt={locale === "ar" ? "الصورة المرفقة" : "Attached image"} width={180} height={140} unoptimized className="mb-2 max-h-40 w-auto max-w-full rounded-xl object-contain" /> : null}
            {message.text.split("\n").map((line, index) => <p key={index} className={index ? "mt-2" : ""}>{line}</p>)}
          </div>
          {message.products?.length ? <div className="mt-3"><p className="mb-2 text-xs font-semibold text-blue-200">{t.matches}</p><div className="grid gap-2 sm:grid-cols-2">{message.products.map((product) => <Link key={product.id} href={`/product/${product.slug}`} className="flex min-w-0 items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-2.5 transition-colors hover:border-cyan-300/60 hover:bg-white/15 focus-visible:outline-cyan-300"><span className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl border border-white/10 bg-white/5">{product.image ? <Image src={product.image} alt="" width={56} height={56} loading="lazy" className="h-full w-full object-contain" /> : <Sparkles className="h-5 w-5 text-blue-200" />}</span><span className="min-w-0"><b className="line-clamp-2 text-xs text-white">{product.name}</b><small className="mt-1 block text-xs font-semibold text-cyan-200">{product.price} · {product.inStock ? t.stock : t.outOfStock}</small></span></Link>)}</div></div> : null}
        </div>)}
        {busy ? <p className="inline-flex items-center gap-2 text-xs text-blue-200" role="status"><LoaderCircle className="h-4 w-4 animate-spin" />{t.thinking}</p> : null}
        <div ref={endRef} />
      </div>
      <div className="border-t border-white/15 bg-white/5 p-4 sm:p-5">
        {messages.length === 1 ? <div className="mb-4 flex flex-wrap gap-2">{t.prompts.map((prompt) => <button type="button" key={prompt} onClick={() => void ask(prompt)} disabled={busy} className="rounded-full border border-white/20 bg-white/10 px-3 py-2 text-start text-xs font-medium text-blue-50 transition-colors hover:border-cyan-300/50 hover:bg-white/20 disabled:opacity-50">{prompt}</button>)}</div> : null}
        {imageData ? <div className="mb-3 inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 p-1.5 pe-2"><Image src={imageData} alt={locale === "ar" ? "الصورة المرفقة" : "Attached image"} width={48} height={48} unoptimized className="h-12 w-12 rounded-lg object-contain" /><span className="text-xs text-blue-100">{locale === "ar" ? "صورة مرفقة" : "Photo attached"}</span><button type="button" onClick={() => setImageData(null)} className="grid h-8 w-8 place-items-center rounded-lg text-blue-100 hover:bg-white/15" aria-label={t.removeImage}><X className="h-4 w-4" /></button></div> : null}
        {listening ? <p className="mb-3 flex items-center gap-2 text-xs text-cyan-200" role="status"><span className="h-2 w-2 animate-pulse rounded-full bg-cyan-300" />{t.listening}</p> : null}
        {error ? <p className="mb-3 rounded-lg border border-rose-300/30 bg-rose-400/10 px-3 py-2 text-xs text-rose-100" role="alert">{error}</p> : null}
        <form onSubmit={submit} className="flex items-end gap-2 rounded-2xl border border-white/20 bg-[#07162d]/65 p-2 shadow-[inset_0_1px_0_rgba(255,255,255,.08)] transition-colors focus-within:border-cyan-300/70">
          <input ref={imageInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => { void selectImage(event.target.files?.[0]); event.target.value = ""; }} aria-label={t.attach} />
          <button type="button" disabled={busy || imageBusy} onClick={() => imageInputRef.current?.click()} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-blue-100 transition-colors hover:bg-white/10 disabled:opacity-40" aria-label={t.attach}>{imageBusy ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}</button>
          <label className="sr-only" htmlFor="tech-assistant-question">{t.placeholder}</label>
          <textarea id="tech-assistant-question" rows={2} maxLength={500} value={question} onChange={(event) => setQuestion(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); if (question.trim()) void ask(question); } }} placeholder={t.placeholder} className="max-h-32 min-h-12 min-w-0 flex-1 resize-y bg-transparent px-2 py-2 text-sm text-white outline-none placeholder:text-blue-200/80" />
          <button type="button" disabled={busy} onClick={toggleListening} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-blue-100 transition-colors hover:bg-white/10 disabled:opacity-40" aria-label={listening ? t.stopVoice : t.voice} aria-pressed={listening}>{listening ? <MicOff className="h-5 w-5 text-cyan-200" /> : <Mic className="h-5 w-5" />}</button>
          <button type="submit" disabled={(!question.trim() && !imageData) || busy || imageBusy} aria-label={t.send} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-blue-300/30 bg-blue-500 text-white shadow-[0_4px_14px_rgba(37,99,235,.35)] transition-colors hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-40"><ArrowUp className="h-5 w-5" /></button>
        </form>
        <p className="mt-2 text-[11px] text-blue-200/80">{t.limit}</p>
      </div>
    </section>
  );
}
