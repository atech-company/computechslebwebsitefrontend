"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { inspectCss } from "@/lib/admin/css-policy";

type Revision = { version: number; createdAt: string; status: string; body: { css?: string } };

export function CodeWorkspace({ initial, revisions }: { initial: string; revisions: Revision[] }) {
  const router = useRouter();
  const [css, setCss] = useState(initial);
  const [width, setWidth] = useState<"desktop" | "mobile">("desktop");
  const [selected, setSelected] = useState<number | null>(revisions[0]?.version ?? null);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const inspected = useMemo(() => inspectCss(css), [css]);
  const previous = revisions.find((revision) => revision.version === selected);

  async function save(status: "draft" | "published") {
    if (!inspected.ok) { setMessage(inspected.message); return; }
    setSaving(true);
    const response = await fetch("/api/admin/documents", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "code", key: "storefront", title: "Storefront CSS", status, body: { css: inspected.css } }) });
    const data = await response.json() as { message?: string };
    setSaving(false);
    setMessage(response.ok ? (status === "published" ? "CSS published." : "CSS draft saved.") : data.message || "Could not save CSS.");
    if (response.ok) router.refresh();
  }
  async function restore(version: number) {
    setSaving(true);
    const response = await fetch("/api/admin/documents", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "code", key: "storefront", version }) });
    const data = await response.json() as { message?: string };
    setSaving(false);
    setMessage(response.ok ? `Restored CSS version ${version}.` : data.message || "Could not restore CSS.");
    if (response.ok) router.refresh();
  }

  const preview = inspected.ok ? `<!doctype html><meta charset="utf-8"><style>body{margin:0;font-family:sans-serif;background:#f8fafc;color:#0f172a}button{border:0;border-radius:999px;padding:10px 16px;background:#2563eb;color:#fff}${inspected.css}</style><main style="padding:24px"><article class="card" style="padding:20px;background:#fff;border-radius:16px"><h1>Storefront preview</h1><p>Custom CSS is plain rules only.</p><button>Add to cart</button></article></main>` : "";

  return <div className="admin-split"><section className="admin-panel"><div className="admin-section-title"><div><p className="admin-kicker">OWNER ONLY</p><h2>Custom CSS</h2></div><div className="flex gap-2"><button className="admin-quiet" disabled={saving} onClick={() => void save("draft")}>Save draft</button><button className="admin-primary" disabled={saving} onClick={() => void save("published")}>Publish</button></div></div><p className="admin-empty">This file cannot read environment variables, WooCommerce credentials, or run scripts. HTML and external URLs are rejected.</p><textarea className="admin-input admin-code" value={css} onChange={(event) => setCss(event.target.value)} spellCheck={false} aria-label="Custom CSS"/>{!inspected.ok ? <p className="admin-feedback">{inspected.message}</p> : null}{message ? <p className="admin-feedback">{message}</p> : null}<div className="admin-revision-list">{revisions.map((revision) => <button key={revision.version} onClick={() => setSelected(revision.version)} className={selected === revision.version ? "selected" : ""}><span>Version {revision.version} · {revision.status}</span><small>{new Date(revision.createdAt).toLocaleString()} · {(revision.body?.css || "").length} chars</small></button>)}{previous ? <button disabled={saving} onClick={() => void restore(previous.version)}>Restore version {previous.version}</button> : null}</div>{previous ? <p className="admin-empty">Selected revision is {(previous.body?.css || "").length - css.length} characters different from the editor.</p> : null}</section><section className="admin-panel"><div className="admin-section-title"><div><p className="admin-kicker">PREVIEW</p><h2>{width === "desktop" ? "Desktop" : "Mobile"}</h2></div><button className="admin-quiet" onClick={() => setWidth(width === "desktop" ? "mobile" : "desktop")}>Switch</button></div>{inspected.ok ? <iframe className={width === "mobile" ? "admin-preview is-mobile" : "admin-preview"} title="CSS preview" sandbox="" srcDoc={preview}/> : <p className="admin-empty">Fix the CSS error to preview it.</p>}{previous ? <textarea className="admin-input admin-code" readOnly value={previous.body?.css || ""} aria-label="Selected revision CSS"/> : null}</section></div>;
}
