"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { AdminBlock } from "@/lib/admin/pages";
import { themeDefaults, type TemplateName, type ThemeTokens } from "@/lib/admin/theme";

type Revision = { version: number; createdAt: string; status: string };
type TemplateState = { title: string; status: "draft" | "published"; blocks: AdminBlock[] };

const names: TemplateName[] = ["product", "category", "collection"];

function blankBlock(): AdminBlock {
  return { id: crypto.randomUUID(), type: "banner", title: "", body: "", ctaLabel: "", ctaHref: "", image: "", hidden: false, settings: {} };
}

export function ThemeWorkspace({ initial, revisions, templates }: { initial: ThemeTokens; revisions: Revision[]; templates: Record<TemplateName, TemplateState> }) {
  const router = useRouter();
  const [theme, setTheme] = useState(initial);
  const [slots, setSlots] = useState(templates);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  async function saveTheme(status: "draft" | "published") {
    setSaving(true);
    setMessage("");
    const response = await fetch("/api/admin/documents", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "theme", key: "global", title: "Store theme", status, body: theme }) });
    const data = await response.json() as { message?: string };
    setSaving(false);
    setMessage(response.ok ? (status === "published" ? "Theme published." : "Theme draft saved.") : data.message || "Could not save the theme.");
    if (response.ok) router.refresh();
  }
  async function restore(version: number) {
    setSaving(true);
    const response = await fetch("/api/admin/documents", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "theme", key: "global", version }) });
    const data = await response.json() as { message?: string };
    setSaving(false);
    setMessage(response.ok ? `Restored theme version ${version}.` : data.message || "Could not restore the theme.");
    if (response.ok) router.refresh();
  }
  async function saveTemplate(name: TemplateName, locale: "en" | "ar", status: "draft" | "published") {
    setSaving(true);
    const slot = slots[name];
    const response = await fetch("/api/admin/documents", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "template", key: `${name}:${locale}`, title: slot.title || name, status, body: { blocks: slot.blocks } }) });
    const data = await response.json() as { message?: string };
    setSaving(false);
    setMessage(response.ok ? `${name} ${locale.toUpperCase()} ${status}.` : data.message || "Could not save that template.");
    if (response.ok) router.refresh();
  }

  return <div className="space-y-6"><section className="admin-panel"><div className="admin-section-title"><div><p className="admin-kicker">GLOBAL TOKENS</p><h2>Theme</h2></div><div className="flex gap-2"><button className="admin-quiet" disabled={saving} onClick={() => void saveTheme("draft")}>Save draft</button><button className="admin-primary" disabled={saving} onClick={() => void saveTheme("published")}>Publish</button></div></div><div className="admin-form admin-split"><div className="admin-form"><label>Logo URL<input className="admin-input" value={theme.logoUrl} onChange={(event) => setTheme({ ...theme, logoUrl: event.target.value })} placeholder="https://"/></label><label>Favicon URL<input className="admin-input" value={theme.faviconUrl} onChange={(event) => setTheme({ ...theme, faviconUrl: event.target.value })} placeholder="https://"/></label><label>Announcement<input className="admin-input" value={theme.announcement} onChange={(event) => setTheme({ ...theme, announcement: event.target.value })}/></label><label>Footer note<input className="admin-input" value={theme.footerNote} onChange={(event) => setTheme({ ...theme, footerNote: event.target.value })}/></label><fieldset className="admin-form rounded-xl border border-[var(--admin-control-border)] p-3"><legend className="px-1 text-sm font-semibold">Seasonal theme</legend><label>Mode<select className="admin-input" value={theme.seasonalTheme} onChange={(event) => setTheme({ ...theme, seasonalTheme: event.target.value as ThemeTokens["seasonalTheme"], seasonalDecorations: event.target.value !== "none" })}><option value="none">Off — original blue theme</option><option value="christmas">Christmas</option></select></label><label className="admin-check">Enabled<input type="checkbox" checked={theme.seasonalDecorations} disabled={theme.seasonalTheme === "none"} onChange={(event) => setTheme({ ...theme, seasonalDecorations: event.target.checked })} /></label><div className="grid gap-3 sm:grid-cols-2"><label>Start date<input className="admin-input" type="date" value={theme.seasonalStart} onChange={(event) => setTheme({ ...theme, seasonalStart: event.target.value })}/></label><label>End date<input className="admin-input" type="date" min={theme.seasonalStart || undefined} value={theme.seasonalEnd} onChange={(event) => setTheme({ ...theme, seasonalEnd: event.target.value })}/></label></div><p className="admin-empty">Leave both dates empty for manual control. Outside the schedule, the standard blue storefront is restored.</p></fieldset><label>Type<select className="admin-input" value={theme.fontFamily} onChange={(event) => setTheme({ ...theme, fontFamily: event.target.value as ThemeTokens["fontFamily"] })}><option value="default">Store default</option><option value="serif">Serif, English only</option></select></label><label>Radius<select className="admin-input" value={theme.radius} onChange={(event) => setTheme({ ...theme, radius: event.target.value as ThemeTokens["radius"] })}><option value="sharp">Sharp</option><option value="rounded">Rounded</option><option value="pill">Pill</option></select></label></div><div className="admin-form"><label>Primary<input className="admin-input" type="color" value={theme.colorPrimary} onChange={(event) => setTheme({ ...theme, colorPrimary: event.target.value })}/></label><label>Accent hover<input className="admin-input" type="color" value={theme.colorAccent} onChange={(event) => setTheme({ ...theme, colorAccent: event.target.value })}/></label><label>Background<input className="admin-input" type="color" value={theme.colorBackground} onChange={(event) => setTheme({ ...theme, colorBackground: event.target.value })}/></label><label>Text<input className="admin-input" type="color" value={theme.colorText} onChange={(event) => setTheme({ ...theme, colorText: event.target.value })}/></label><div className="admin-swatch" style={{ background: theme.colorBackground, color: theme.colorText }}><b style={{ color: theme.colorPrimary }}>Preview</b><p>Accent colors publish to the storefront. Background and text apply in light mode so dark mode can still switch.</p><span style={{ background: theme.colorPrimary }}>Button</span></div></div></div>{message ? <p className="admin-feedback">{message}</p> : null}{revisions.length ? <div className="admin-revision-list"><b>Theme revisions</b>{revisions.map((revision) => <button key={revision.version} disabled={saving} onClick={() => void restore(revision.version)}><span>Version {revision.version} · {revision.status}</span><small>{new Date(revision.createdAt).toLocaleString()}</small></button>)}</div> : <p className="admin-empty">No theme has been saved yet. Defaults stay on the storefront until you publish.</p>}</section>{names.map((name) => <TemplateEditor key={name} name={name} slot={slots[name]} saving={saving} onChange={(slot) => setSlots({ ...slots, [name]: slot })} onSave={(locale, status) => void saveTemplate(name, locale, status)} />)}<p className="admin-empty">Homepage sections stay in Content. These slots publish a banner on product, category, and collection pages. WooCommerce still owns checkout.</p></div>;
}

function TemplateEditor({ name, slot, saving, onChange, onSave }: { name: TemplateName; slot: TemplateState; saving: boolean; onChange: (slot: TemplateState) => void; onSave: (locale: "en" | "ar", status: "draft" | "published") => void }) {
  const [locale, setLocale] = useState<"en" | "ar">("en");
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/admin/documents?kind=template&key=${name}:${locale}`).then((response) => response.ok ? response.json() : null).then((data: { document?: { title?: string; status?: "draft" | "published"; body?: { blocks?: AdminBlock[] } } } | null) => {
      if (cancelled || !data) return;
      if (!data.document) { onChange({ title: name, status: "draft", blocks: [] }); return; }
      onChange({ title: data.document.title || name, status: data.document.status === "published" ? "published" : "draft", blocks: data.document.body?.blocks || [] });
    }).catch(() => undefined);
    return () => { cancelled = true; };
  }, [locale, name]);
  return <section className="admin-panel"><div className="admin-section-title"><div><p className="admin-kicker">TEMPLATE</p><h2>{name}</h2></div><div className="flex gap-2"><select className="admin-input" value={locale} onChange={(event) => setLocale(event.target.value as "en" | "ar")}><option value="en">English</option><option value="ar">Arabic</option></select><button className="admin-quiet" disabled={saving} onClick={() => onSave(locale, "draft")}>Save draft</button><button className="admin-primary" disabled={saving} onClick={() => onSave(locale, "published")}>Publish</button></div></div><div className="admin-form">{slot.blocks.map((block, index) => <div key={block.id} className="admin-builder-block"><div className="admin-block-head"><b>{block.type}</b><button type="button" onClick={() => onChange({ ...slot, blocks: slot.blocks.filter((_, item) => item !== index) })}>Remove</button></div><input className="admin-input" value={block.title} placeholder="Heading" onChange={(event) => onChange({ ...slot, blocks: slot.blocks.map((item, itemIndex) => itemIndex === index ? { ...item, title: event.target.value } : item) })}/><textarea className="admin-input" value={block.body} placeholder="Body" onChange={(event) => onChange({ ...slot, blocks: slot.blocks.map((item, itemIndex) => itemIndex === index ? { ...item, body: event.target.value } : item) })}/></div>)}<button className="admin-quiet" type="button" onClick={() => onChange({ ...slot, blocks: [...slot.blocks, blankBlock()] })}>Add section</button></div></section>;
}

export const emptyTheme = themeDefaults;
