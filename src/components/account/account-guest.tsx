"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { LoginForm } from "@/components/account/login-form";
import { RegisterForm } from "@/components/account/register-form";
import { cn } from "@/lib/utils";
import type { PublicAuthConfig } from "@/lib/auth/config";

export function AccountGuest({ config }: { config: PublicAuthConfig }) {
  const t = useTranslations("account");
  const [mode, setMode] = useState<"login" | "register">("login");

  return (
    <div className="mx-auto max-w-md">
      <div className="grid grid-cols-2 gap-1 rounded-2xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-900">
        {(["login", "register"] as const).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setMode(item)}
            className={cn(
              "h-11 rounded-xl text-sm font-semibold transition",
              mode === item
                ? "bg-white text-[#0B1120] shadow-sm dark:bg-slate-950 dark:text-white"
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200",
            )}
            aria-pressed={mode === item}
          >
            {item === "login" ? t("login") : t("register")}
          </button>
        ))}
      </div>
      <div className="mt-6">
        {mode === "login" ? (
          <LoginForm config={config} nextPath="/account" />
        ) : (
          <RegisterForm config={config} nextPath="/account" />
        )}
      </div>
    </div>
  );
}
