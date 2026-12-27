"use client";

import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { buildProductWhatsAppUrl } from "@/lib/product-whatsapp";

type Props = {
  phone: string;
  productName: string;
  productUrl: string;
  imageUrl?: string | null;
};

export function ProductWhatsAppInquiry({ phone, productName, productUrl, imageUrl }: Props) {
  const t = useTranslations("product");
  const locale = useLocale();
  const [question, setQuestion] = useState("");
  const href = buildProductWhatsAppUrl({
    phone,
    productName,
    productUrl,
    imageUrl,
    question: question.trim() || t("whatsappDefaultQuestion"),
    locale,
  });

  if (!href) return null;

  return (
    <div className="mt-3 rounded-xl border border-emerald-700/25 bg-emerald-50/50 p-3 dark:border-emerald-500/25 dark:bg-emerald-950/20">
      <label htmlFor="product-whatsapp-question" className="mb-1.5 block text-sm font-medium text-slate-900 dark:text-slate-100">
        {t("whatsappQuestionLabel")}
      </label>
      <input
        id="product-whatsapp-question"
        type="text"
        value={question}
        onChange={(event) => setQuestion(event.target.value)}
        placeholder={t("whatsappDefaultQuestion")}
        maxLength={500}
        className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-950 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
      />
      <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">{t("whatsappIncludes")}</p>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white transition duration-200 hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 active:scale-[0.99] dark:bg-emerald-600 dark:hover:bg-emerald-500"
      >
        <MessageCircle className="h-5 w-5" aria-hidden="true" />
        {t("whatsapp")}
      </a>
    </div>
  );
}
