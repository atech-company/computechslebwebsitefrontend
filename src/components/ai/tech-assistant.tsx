"use client";

import { FormEvent, useRef, useState } from "react";
import Image from "next/image";
import { ArrowUp, Bot, LoaderCircle, RotateCcw, Sparkles } from "lucide-react";
import { Link } from "@/i18n/navigation";

type ProductSuggestion = { id: number; name: string; slug: string; price: string; image: string | null; inStock: boolean };
type Message = { id: string; role: "user" | "assistant"; text: string; products?: ProductSuggestion[] };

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
  },
};

export function TechAssistant({ locale }: { locale: "en" | "ar" }) {
  const t = copy[locale];
  const [messages, setMessages] = useState<Message[]>([{ id: "welcome", role: "assistant", text: t.welcome }]);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  async function ask(text: string) {
    const clean = text.trim();
    if (!clean || busy) return;
    const previous = messages.filter((message) => message.id !== "welcome").slice(-6).map(({ role, text: content }) => ({ role, content }));
    setQuestion("");
    setError("");
    setBusy(true);
    setMessages((current) => [...current, { id: crypto.randomUUID(), role: "user", text: clean }]);
    try {
      const response = await fetch("/api/tech-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: clean, locale, history: previous }),
      });
      const data = await response.json() as { answer?: string; products?: ProductSuggestion[]; message?: string };
      if (!response.ok || !data.answer) throw new Error(data.message || t.error);
      setMessages((current) => [...current, { id: crypto.randomUUID(), role: "assistant", text: data.answer!, products: data.products }]);
      requestAnimationFrame(() => endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t.error);
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void ask(question);
  }

  return (
    <section className="ai-glass-panel flex min-h-[420px] min-w-0 flex-col overflow-hidden rounded-[1.5rem] sm:min-h-[580px]" aria-label={locale === "ar" ? "محادثة المساعد التقني" : "Tech assistant conversation"}>
      <div className="flex items-center justify-between gap-3 border-b border-white/15 bg-white/5 px-4 py-3.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-cyan-200/20 bg-cyan-300/10 text-cyan-200"><Bot className="h-5 w-5" /></span><div><h2 className="text-sm font-semibold text-white">Computechs AI</h2><p className="text-xs text-blue-200">{locale === "ar" ? "مساعدك للتقنية" : "Your technology guide"}</p></div></div>
        <button type="button" disabled={busy} onClick={() => { setMessages([{ id: "welcome", role: "assistant", text: t.welcome }]); setQuestion(""); setError(""); }} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 text-xs font-medium text-blue-100 transition-colors hover:bg-white/20 hover:text-white disabled:opacity-50" aria-label={t.reset}><RotateCcw className="h-3.5 w-3.5" /><span className="hidden sm:inline">{t.reset}</span></button>
      </div>
      <div className="flex-1 space-y-4 px-4 py-5 sm:px-5" aria-live="polite" aria-relevant="additions text">
        {messages.map((message) => <div key={message.id} className={message.role === "user" ? "ms-auto max-w-[88%]" : "max-w-[95%]"}>
          <div className={message.role === "user" ? "rounded-2xl rounded-se-sm border border-blue-300/30 bg-gradient-to-br from-blue-500/90 to-blue-700/80 px-4 py-3 text-sm leading-6 text-white shadow-[0_8px_24px_rgba(9,32,93,.2)]" : "rounded-2xl rounded-ss-sm border border-white/15 bg-white/10 px-4 py-3 text-sm leading-6 text-blue-50 shadow-[inset_0_1px_0_rgba(255,255,255,.08)]"}>
            {message.text.split("\n").map((line, index) => <p key={index} className={index ? "mt-2" : ""}>{line}</p>)}
          </div>
          {message.products?.length ? <div className="mt-3"><p className="mb-2 text-xs font-semibold text-blue-200">{t.matches}</p><div className="grid gap-2 sm:grid-cols-2">{message.products.map((product) => <Link key={product.id} href={`/product/${product.slug}`} className="flex min-w-0 items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-2.5 transition-colors hover:border-cyan-300/60 hover:bg-white/15 focus-visible:outline-cyan-300"><span className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl border border-white/10 bg-white/5">{product.image ? <Image src={product.image} alt="" width={56} height={56} loading="lazy" className="h-full w-full object-contain" /> : <Sparkles className="h-5 w-5 text-blue-200" />}</span><span className="min-w-0"><b className="line-clamp-2 text-xs text-white">{product.name}</b><small className="mt-1 block text-xs font-semibold text-cyan-200">{product.price} · {product.inStock ? t.stock : t.outOfStock}</small></span></Link>)}</div></div> : null}
        </div>)}
        {busy ? <p className="inline-flex items-center gap-2 text-xs text-blue-200" role="status"><LoaderCircle className="h-4 w-4 animate-spin" />{t.thinking}</p> : null}
        <div ref={endRef} />
      </div>
      <div className="border-t border-white/15 bg-white/5 p-4 sm:p-5">
        {messages.length === 1 ? <div className="mb-4 flex flex-wrap gap-2">{t.prompts.map((prompt) => <button type="button" key={prompt} onClick={() => void ask(prompt)} disabled={busy} className="rounded-full border border-white/20 bg-white/10 px-3 py-2 text-start text-xs font-medium text-blue-50 transition-colors hover:border-cyan-300/50 hover:bg-white/20 disabled:opacity-50">{prompt}</button>)}</div> : null}
        {error ? <p className="mb-3 rounded-lg border border-rose-300/30 bg-rose-400/10 px-3 py-2 text-xs text-rose-100" role="alert">{error}</p> : null}
        <form onSubmit={submit} className="flex items-end gap-2 rounded-2xl border border-white/20 bg-[#07162d]/65 p-2 shadow-[inset_0_1px_0_rgba(255,255,255,.08)] transition-colors focus-within:border-cyan-300/70">
          <label className="sr-only" htmlFor="tech-assistant-question">{t.placeholder}</label>
          <textarea id="tech-assistant-question" rows={2} maxLength={500} value={question} onChange={(event) => setQuestion(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); if (question.trim()) void ask(question); } }} placeholder={t.placeholder} className="max-h-32 min-h-12 min-w-0 flex-1 resize-y bg-transparent px-2 py-2 text-sm text-white outline-none placeholder:text-blue-200/80" />
          <button type="submit" disabled={!question.trim() || busy} aria-label={t.send} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-blue-300/30 bg-blue-500 text-white shadow-[0_4px_14px_rgba(37,99,235,.35)] transition-colors hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-40"><ArrowUp className="h-5 w-5" /></button>
        </form>
        <p className="mt-2 text-[11px] text-blue-200/80">{t.limit}</p>
      </div>
    </section>
  );
}
