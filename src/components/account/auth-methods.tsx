"use client";

import { FormEvent, useState } from "react";
import { Smartphone } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { PublicAuthConfig } from "@/lib/auth/config";
import { safeAuthReturnPath } from "@/lib/auth/redirect";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path fill="#EA4335" d="M12 10.2v3.6h5.1c-.2 1.2-.9 2.2-1.9 2.9l3.1 2.4c1.8-1.7 2.8-4.1 2.8-7 0-.7-.1-1.4-.2-2H12z" />
      <path fill="#34A853" d="M6.6 14.4a6 6 0 0 1 0-4.8L3.3 7.1a10 10 0 0 0 0 9.8l3.3-2.5z" />
      <path fill="#4285F4" d="M12 6.2c1.3 0 2.5.5 3.4 1.3l2.5-2.5A8.6 8.6 0 0 0 12 3a9.9 9.9 0 0 0-8.7 4.1l3.3 2.5A6 6 0 0 1 12 6.2z" />
      <path fill="#FBBC05" d="M12 21a8.6 8.6 0 0 0 5.9-2.1l-3.1-2.4A6 6 0 0 1 6.6 14.4l-3.3 2.5A9.9 9.9 0 0 0 12 21z" />
    </svg>
  );
}

export function AuthMethods({
  collectName,
  config,
  nextPath = "/account",
  source,
}: {
  collectName: boolean;
  config: PublicAuthConfig;
  nextPath?: string;
  source: "login" | "register";
}) {
  const t = useTranslations("account");
  const locale = useLocale();
  const router = useRouter();
  const safeNext = safeAuthReturnPath(nextPath);
  const [phone, setPhone] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [otp, setOtp] = useState("");
  const [sent, setSent] = useState(false);
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function requestCode() {
    if (collectName && (!firstName.trim() || !lastName.trim())) {
      setError(t("nameRequired"));
      return;
    }
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/phone/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone,
          firstName: collectName ? firstName : undefined,
          lastName: collectName ? lastName : undefined,
        }),
      });
      const data = (await response.json()) as {
        message?: string;
        phone?: string;
        devOtp?: string;
      };
      if (!response.ok) {
        setError(data.message || t("authError"));
        return;
      }
      if (data.phone) setPhone(data.phone);
      setOtp("");
      setSent(true);
      setDevOtp(data.devOtp || null);
    } catch {
      setError(t("authError"));
    } finally {
      setPending(false);
    }
  }

  async function sendCode(event: FormEvent) {
    event.preventDefault();
    await requestCode();
  }

  async function verifyCode(event: FormEvent) {
    event.preventDefault();
    if (otp.length !== 6) {
      setError(t("otpMustBeSixDigits"));
      return;
    }
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/phone/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone,
          otp,
          firstName: collectName ? firstName : undefined,
          lastName: collectName ? lastName : undefined,
        }),
      });
      const data = (await response.json()) as { message?: string };
      if (!response.ok) {
        setError(data.message || t("authError"));
        return;
      }
      router.push(safeNext as "/account");
      router.refresh();
    } catch {
      setError(t("authError"));
    } finally {
      setPending(false);
    }
  }

  const googleHref = `/api/auth/google?locale=${locale}&source=${source}&next=${encodeURIComponent(safeNext)}`;

  return (
    <div className="space-y-4">
      {config.google ? (
        <Button variant="outline" className="h-12 w-full bg-white text-slate-800 shadow-sm hover:bg-slate-50 dark:bg-slate-950 dark:text-slate-100" asChild>
          <a href={googleHref}>
            <GoogleIcon />
            {t("continueWithGoogle")}
          </a>
        </Button>
      ) : (
        <div className="space-y-1.5">
          <Button variant="outline" className="h-12 w-full" disabled>
            <GoogleIcon />
            {t("continueWithGoogle")}
          </Button>
          <p className="text-center text-xs text-muted">{t("googleUnavailable")}</p>
        </div>
      )}

      <div className="relative py-1 text-center text-xs uppercase tracking-widest text-muted">
        <span className="relative z-10 bg-card px-3">{t("orContinueWith")}</span>
        <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-border" />
      </div>

      {config.phone ? (
        <form id="phone" className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900/60" onSubmit={sent ? verifyCode : sendCode}>
          <p className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
            <Smartphone className="h-4 w-4 text-blue-600" />
            {t("continueWithPhone")}
          </p>
          {collectName ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor={`${source}-phone-first`}>{t("firstName")}</Label>
                <Input id={`${source}-phone-first`} value={firstName} onChange={(event) => setFirstName(event.target.value)} autoComplete="given-name" disabled={sent} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`${source}-phone-last`}>{t("lastName")}</Label>
                <Input id={`${source}-phone-last`} value={lastName} onChange={(event) => setLastName(event.target.value)} autoComplete="family-name" disabled={sent} required />
              </div>
            </div>
          ) : null}
          <div className="space-y-1.5">
            <Label htmlFor={`${source}-phone`}>{t("phone")}</Label>
            <Input id={`${source}-phone`} type="tel" inputMode="tel" placeholder="+961 71 123 456" value={phone} onChange={(event) => setPhone(event.target.value)} autoComplete="tel" disabled={sent} required />
          </div>
          {sent ? (
            <div className="space-y-2">
              <Label htmlFor={`${source}-otp`}>{t("otp")}</Label>
              <Input
                id={`${source}-otp`}
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder={t("otpPlaceholder")}
                className="h-12 text-center font-mono text-lg tracking-[0.4em]"
                value={otp}
                onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                maxLength={6}
                pattern="[0-9]{6}"
                required
                autoFocus
              />
              <p className="text-xs text-muted">
                {devOtp ? t("devOtpHint", { code: devOtp }) : t("codeSentTo", { phone })}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={() => void requestCode()}>{t("resendCode")}</Button>
                <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={() => { setSent(false); setOtp(""); setDevOtp(null); setError(null); }}>{t("changePhone")}</Button>
              </div>
            </div>
          ) : null}
          <div aria-live="polite">
            {error ? <p className="text-sm text-red-600">{error}</p> : null}
          </div>
          <Button type="submit" className="h-12 w-full bg-[#0B1120] text-white hover:bg-black" disabled={pending}>
            {pending ? t("pleaseWait") : sent ? t("verifyCode") : t("continueWithPhone")}
          </Button>
        </form>
      ) : (
        <p className="rounded-xl border border-border bg-slate-50 p-3 text-center text-sm text-muted dark:bg-slate-900">
          {t("phoneUnavailable")}
        </p>
      )}
    </div>
  );
}
