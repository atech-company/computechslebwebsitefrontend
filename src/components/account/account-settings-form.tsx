"use client";

import { FormEvent, use, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AuthUser } from "@/lib/auth/session";

export function AccountSettingsForm({ user }: { user: AuthUser }) {
  const t = useTranslations("account");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setMessage(null);
    setError(null);
    try {
      const response = await fetch("/api/auth/account", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: form.get("firstName"),
          lastName: form.get("lastName"),
          phone: form.get("phone"),
        }),
      });
      const data = (await response.json()) as { message?: string };
      if (!response.ok) {
        setError(data.message || t("authError"));
        return;
      }
      setMessage(t("settingsSaved"));
    } catch {
      setError(t("authError"));
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="max-w-md space-y-4" onSubmit={submit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="settings-first">{t("firstName")}</Label>
          <Input id="settings-first" name="firstName" defaultValue={user.firstName} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="settings-last">{t("lastName")}</Label>
          <Input id="settings-last" name="lastName" defaultValue={user.lastName} required />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="settings-email">{t("email")}</Label>
        <Input id="settings-email" type="email" defaultValue={user.email} disabled />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="settings-phone">{t("phone")}</Label>
        <Input id="settings-phone" name="phone" type="tel" defaultValue={user.phone || ""} />
      </div>
      <div aria-live="polite">
        {message ? <p className="text-sm text-green-700 dark:text-green-400">{message}</p> : null}
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
      </div>
      <Button type="submit" disabled={pending}>{pending ? t("pleaseWait") : t("saveSettings")}</Button>
    </form>
  );
}





