"use client";

import { FormEvent, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { WooCustomer } from "@/lib/auth/customers";

export function AccountAddressForm({ billing = {} }: { billing?: WooCustomer["billing"] }) {
  const t = useTranslations("account");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const fields = ["first_name", "last_name", "company", "address_1", "address_2", "city", "state", "postcode", "country", "phone"] as const;
    const nextBilling = Object.fromEntries(fields.map((field) => [field, String(form.get(field) || "")]));
    setPending(true);
    setMessage(null);
    setError(null);
    try {
      const response = await fetch("/api/auth/account", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ billing: nextBilling }),
      });
      const data = (await response.json()) as { message?: string };
      if (!response.ok) {
        setError(data.message || t("authError"));
        return;
      }
      setMessage(t("addressSaved"));
    } catch {
      setError(t("authError"));
    } finally {
      setPending(false);
    }
  }

  const field = (name: keyof NonNullable<WooCustomer["billing"]>) => billing?.[name] || "";

  return (
    <form className="max-w-xl space-y-4" onSubmit={submit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5"><Label htmlFor="address-first">{t("firstName")}</Label><Input id="address-first" name="first_name" defaultValue={field("first_name")} required /></div>
        <div className="space-y-1.5"><Label htmlFor="address-last">{t("lastName")}</Label><Input id="address-last" name="last_name" defaultValue={field("last_name")} required /></div>
      </div>
      <div className="space-y-1.5"><Label htmlFor="address-company">{t("company")}</Label><Input id="address-company" name="company" defaultValue={field("company")} /></div>
      <div className="space-y-1.5"><Label htmlFor="address-line1">{t("address")}</Label><Input id="address-line1" name="address_1" defaultValue={field("address_1")} required /></div>
      <div className="space-y-1.5"><Label htmlFor="address-line2">{t("addressLine2")}</Label><Input id="address-line2" name="address_2" defaultValue={field("address_2")} /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5"><Label htmlFor="address-city">{t("city")}</Label><Input id="address-city" name="city" defaultValue={field("city")} required /></div>
        <div className="space-y-1.5"><Label htmlFor="address-state">{t("state")}</Label><Input id="address-state" name="state" defaultValue={field("state")} /></div>
        <div className="space-y-1.5"><Label htmlFor="address-postcode">{t("postcode")}</Label><Input id="address-postcode" name="postcode" defaultValue={field("postcode")} /></div>
        <div className="space-y-1.5"><Label htmlFor="address-country">{t("country")}</Label><Input id="address-country" name="country" defaultValue={field("country") || "LB"} maxLength={2} required /></div>
      </div>
      <div className="space-y-1.5"><Label htmlFor="address-phone">{t("phone")}</Label><Input id="address-phone" name="phone" type="tel" defaultValue={field("phone")} required /></div>
      <div aria-live="polite">
        {message ? <p className="text-sm text-green-700 dark:text-green-400">{message}</p> : null}
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
      </div>
      <Button type="submit" disabled={pending}>{pending ? t("pleaseWait") : t("saveAddress")}</Button>
    </form>
  );
}
