"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export function AdminLoginForm() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPending(true); setMessage("");
    const data = new FormData(event.currentTarget);
    const response = await fetch("/api/admin/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: data.get("email"), password: data.get("password") }) });
    const result = await response.json() as { message?: string };
    setPending(false);
    if (!response.ok) { setMessage(result.message || "Could not sign in."); return; }
    router.replace("/admin"); router.refresh();
  }
  return <form onSubmit={submit} className="admin-glass w-full max-w-md space-y-5 p-7 sm:p-9">
    <div><p className="admin-kicker">COMPUTECHS OPERATIONS</p><h1 className="mt-3 text-3xl font-semibold tracking-tight">Welcome back.</h1><p className="mt-2 text-sm text-slate-500">Use your separate dashboard account.</p></div>
    <label className="block text-sm font-medium">Email<input required name="email" type="email" autoComplete="email" className="admin-input mt-2" /></label>
    <label className="block text-sm font-medium">Password<input required name="password" type="password" minLength={8} autoComplete="current-password" className="admin-input mt-2" /></label>
    {message ? <p className="text-sm text-rose-600">{message}</p> : null}
    <button disabled={pending} className="admin-primary w-full">{pending ? "Signing in…" : "Sign in"}</button>
  </form>;
}
