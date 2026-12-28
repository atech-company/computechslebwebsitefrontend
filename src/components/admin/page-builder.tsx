"use client";

import { useEffect, useState } from "react";
import { Copy, EyeOff, Plus, Save, Send, Trash2 } from "lucide-react";
import type { AdminBlock, AdminPage } from "@/lib/admin/pages";

const choices: Array<{ type: AdminBlock["type"]; label: string }> = [
  { type: "hero", label: "Hero" },
  { type: "product-collection", label: "Product grid" },
  { type: "category-slider", label: "Category rail" },
  { type: "banner", label: "Banner" },
  { type: "text", label: "Rich text" },
  { type: "media", label: "Media" },
  { type: "testimonial", label: "Testimonial" },
  { type: "faq", label: "FAQ" },
  { type: "countdown", label: "Countdown" },
];

const empty = (): AdminPage => ({ id: "", slug: "home", locale: "en", title: "Homepage", seoDescription: "", status: "draft", blocks: [], version: 0, updatedAt: "" });
type Revision = { version: number; title: string; createdAt: string };

export function PageBuilder({ initial }: { initial: AdminPage[] }) {
  const [pages, setPages] = useState(initial);
  const [page, setPage] = useState<AdminPage>(initial[0] || empty());
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const request = page.id
      ? fetch(`/api/admin/pages/revisions?pageId=${encodeURIComponent(page.id)}`, { signal: controller.signal })
        .then((response) => response.ok ? response.json() as Promise<{ revisions?: Revision[] }> : null)
      : Promise.resolve(null);
    void request.then((data) => {
      if (!controller.signal.aborted) setRevisions(data?.revisions || []);
    }).catch(() => undefined);
    return () => controller.abort();
  }, [page.id, page.version]);

  function updateBlock(index: number, patch: Partial<AdminBlock>) {
    setPage((current) => ({ ...current, blocks: current.blocks.map((block, item) => item === index ? { ...block, ...patch } : block) }));
  }
  function add(type: AdminBlock["type"]) {
    setPage((current) => ({ ...current, blocks: [...current.blocks, { id: crypto.randomUUID(), type, title: "", body: "", ctaLabel: "", ctaHref: "", image: "", hidden: false, settings: {} }] }));
  }
  function openPolicy(slug: "privacy-policy" | "terms-of-use", locale: "en" | "ar") {
    const existing = pages.find((item) => item.slug === slug && item.locale === locale);
    setPage(existing || { ...empty(), slug, locale, title: slug === "privacy-policy" ? (locale === "ar" ? "سياسة الخصوصية" : "Privacy Policy") : (locale === "ar" ? "شروط الاستخدام" : "Terms of Use"), blocks: [] });
  }
  function move(index: number, direction: -1 | 1) {
    setPage((current) => {
      const next = index + direction;
      if (next < 0 || next >= current.blocks.length) return current;
      const blocks = [...current.blocks];
      const [item] = blocks.splice(index, 1);
      blocks.splice(next, 0, item);
      return { ...current, blocks };
    });
  }
  async function upload(index: number, file: File) {
    setMessage("Preparing upload…");
    const response = await fetch("/api/admin/media/sign", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: file.name, type: file.type, size: file.size }) });
    const signed = await response.json() as { uploadUrl?: string; publicUrl?: string; message?: string };
    if (!response.ok || !signed.uploadUrl || !signed.publicUrl) { setMessage(signed.message || "Could not prepare upload."); return; }
    const uploaded = await fetch(signed.uploadUrl, { method: "PUT", headers: { "Content-Type": file.type, "Cache-Control": "public, max-age=31536000, immutable" }, body: file });
    if (!uploaded.ok) { setMessage("Image upload failed. Check the object-storage CORS policy."); return; }
    updateBlock(index, { image: signed.publicUrl });
    setMessage("Image uploaded. Save or publish the page to keep it.");
  }
  async function save(status: "draft" | "published") {
    if (status === "published" && (page.slug === "privacy-policy" || page.slug === "terms-of-use") && !page.blocks.some((block) => !block.hidden && block.body.trim())) {
      setMessage("Add approved policy text in a visible block before publishing.");
      return;
    }
    setSaving(true);
    setMessage("");
    const response = await fetch("/api/admin/pages", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...page, id: page.id || undefined, status }) });
    const data = await response.json() as { page?: AdminPage; message?: string };
    setSaving(false);
    if (!response.ok || !data.page) { setMessage(data.message || "Could not save page."); return; }
    setPage(data.page);
    setPages((items) => [data.page!, ...items.filter((item) => item.id !== data.page!.id)]);
    setMessage(status === "published" ? "Published to the storefront." : "Draft saved.");
  }
  async function removePage(item: AdminPage) {
    if (!item.id) return;
    if (!window.confirm(`Delete “${item.title}”? This removes it from the storefront.`)) return;
    setSaving(true);
    const response = await fetch("/api/admin/pages", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: item.id }) });
    const data = await response.json() as { message?: string };
    setSaving(false);
    if (!response.ok) { setMessage(data.message || "Could not delete page."); return; }
    setPages((items) => {
      const remaining = items.filter((entry) => entry.id !== item.id);
      if (page.id === item.id) setPage(remaining[0] || empty());
      return remaining;
    });
    setMessage("Page deleted.");
  }
  async function restore(version: number) {
    if (!page.id) return;
    setSaving(true);
    const response = await fetch("/api/admin/pages/revisions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pageId: page.id, version }) });
    const data = await response.json() as { page?: AdminPage; message?: string };
    setSaving(false);
    if (!response.ok || !data.page) { setMessage(data.message || "Could not restore that revision."); return; }
    setPage(data.page);
    setPages((items) => [data.page!, ...items.filter((item) => item.id !== data.page!.id)]);
    setMessage(`Restored version ${version}.`);
  }
  async function removeRevision(version: number) {
    if (!page.id) return;
    setSaving(true);
    const response = await fetch("/api/admin/pages/revisions", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pageId: page.id, version }) });
    const data = await response.json() as { revisions?: Revision[]; message?: string };
    setSaving(false);
    if (!response.ok) { setMessage(data.message || "Could not remove that revision."); return; }
    setRevisions(data.revisions || []);
    setMessage(`Removed version ${version}.`);
  }
  async function clearRevisions() {
    if (!page.id) return;
    if (!window.confirm("Remove every older revision and keep only the live version?")) return;
    setSaving(true);
    const response = await fetch("/api/admin/pages/revisions", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pageId: page.id, all: true }) });
    const data = await response.json() as { revisions?: Revision[]; message?: string };
    setSaving(false);
    if (!response.ok) { setMessage(data.message || "Could not clear revisions."); return; }
    setRevisions(data.revisions || []);
    setMessage("Older revisions removed.");
  }

  return (
    <div className="admin-pages-builder">
      <section className="admin-pages-intro">
        <div>
          <p className="admin-kicker">STOREFRONT CONTENT</p>
          <h2>Pages, made for your store.</h2>
          <p>Manage page sections, search descriptions, and published versions in one workspace.</p>
        </div>
        <div className="admin-pages-intro-actions">
          <span>{pages.length} {pages.length === 1 ? "page" : "pages"}</span>
          <button type="button" className="admin-primary" onClick={() => setPage(empty())}>
            <Plus size={16} /> New page
          </button>
        </div>
      </section>

      <div className="admin-builder">
        <aside className="admin-builder-list" aria-label="Pages and revisions">
          <div className="admin-builder-list-heading">
            <div>
              <p className="admin-kicker">LIBRARY</p>
              <h3>Your pages</h3>
            </div>
            <span>{pages.length}</span>
          </div>

          <div className="admin-pages-list">
            {pages.length ? pages.map((item) => (
              <div key={item.id} className={"admin-page-row" + (item.id === page.id ? " selected" : "")}>
                <button type="button" onClick={() => setPage(item)} aria-current={item.id === page.id ? "page" : undefined}>
                  <span>{item.title || "Untitled page"}</span>
                  <small>{item.locale.toUpperCase()} · v{item.version}</small>
                  <em className={"admin-page-status " + item.status}>{item.status}</em>
                </button>
                <button type="button" className="admin-danger" disabled={saving} aria-label={"Delete " + item.title} onClick={() => void removePage(item)}>
                  <Trash2 size={14} />
                </button>
              </div>
            )) : <p className="admin-pages-list-empty">No saved pages yet. Create one to begin.</p>}
          </div>

          <div className="admin-policy-shortcuts">
            <p className="admin-kicker">POLICY PAGES</p>
            <p>Choose a page and language to edit approved policy text.</p>
            <div>
              {(["privacy-policy", "terms-of-use"] as const).flatMap((slug) => (["en", "ar"] as const).map((locale) => (
                <button key={slug + "-" + locale} type="button" className="admin-quiet" onClick={() => openPolicy(slug, locale)}>
                  {slug === "privacy-policy" ? "Privacy" : "Terms"} <small>{locale.toUpperCase()}</small>
                </button>
              )))}
            </div>
          </div>

          {revisions.length ? (
            <div className="admin-revision-list">
              <div className="admin-builder-list-heading">
                <div><p className="admin-kicker">HISTORY</p><h3>Revisions</h3></div>
                <button type="button" className="admin-quiet" disabled={saving} onClick={() => void clearRevisions()}>Clear</button>
              </div>
              {revisions.map((revision) => (
                <div key={revision.version} className="admin-page-row">
                  <button type="button" onClick={() => void restore(revision.version)} disabled={saving}>
                    <span>Version {revision.version}</span>
                    <small>{new Date(revision.createdAt).toLocaleString()}</small>
                  </button>
                  <button type="button" className="admin-danger" disabled={saving || revision.version === page.version} aria-label={"Delete version " + revision.version} onClick={() => void removeRevision(revision.version)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          ) : null}
        </aside>

        <section className="admin-builder-workspace" aria-label="Page editor">
          <header className="admin-builder-header">
            <div className="admin-builder-heading">
              <p className="admin-kicker">PAGE EDITOR</p>
              <label htmlFor="admin-page-title">Page title</label>
              <input id="admin-page-title" value={page.title} onChange={(event) => setPage({ ...page, title: event.target.value })} className="admin-title-input" placeholder="Untitled page" />
              <span className={"admin-page-status " + page.status}>{page.status}</span>
            </div>
            <div className="admin-builder-actions">
              <button type="button" onClick={() => void save("draft")} className="admin-quiet" disabled={saving}><Save size={16} />Save draft</button>
              <button type="button" onClick={() => void save("published")} className="admin-primary" disabled={saving}><Send size={16} />{saving ? "Saving…" : "Publish"}</button>
            </div>
          </header>

          <div className="admin-page-meta">
            <label>URL slug<input value={page.slug} onChange={(event) => setPage({ ...page, slug: event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} placeholder="my-page" /></label>
            <label>Language<select value={page.locale} onChange={(event) => setPage({ ...page, locale: event.target.value as "en" | "ar" })}><option value="en">English</option><option value="ar">Arabic</option></select></label>
            <label>Search description<input value={page.seoDescription} onChange={(event) => setPage({ ...page, seoDescription: event.target.value })} placeholder="A short description for search results" /></label>
          </div>
          {message ? <p className="admin-feedback" role="status">{message}</p> : null}

          <div className="admin-builder-section-heading">
            <div><p className="admin-kicker">LAYOUT</p><h3>Page sections</h3></div>
            <span>{page.blocks.length} {page.blocks.length === 1 ? "section" : "sections"}</span>
          </div>

          <div className="admin-block-canvas">
            {page.blocks.length ? page.blocks.map((block, index) => (
              <article key={block.id} className={"admin-builder-block" + (block.hidden ? " is-hidden" : "")}>
                <div className="admin-block-head">
                  <span className="admin-block-order">{String(index + 1).padStart(2, "0")}</span>
                  <div><b>{choices.find((choice) => choice.type === block.type)?.label}</b><small>{block.hidden ? "Hidden on storefront" : "Visible section"}</small></div>
                  <div className="admin-block-actions">
                    <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label="Move section up">↑</button>
                    <button type="button" onClick={() => move(index, 1)} disabled={index === page.blocks.length - 1} aria-label="Move section down">↓</button>
                    <button type="button" onClick={() => setPage((current) => ({ ...current, blocks: [...current.blocks.slice(0, index + 1), { ...block, id: crypto.randomUUID() }, ...current.blocks.slice(index + 1)] }))} aria-label="Duplicate section"><Copy size={15} /></button>
                    <button type="button" onClick={() => updateBlock(index, { hidden: !block.hidden })} aria-label={block.hidden ? "Show section" : "Hide section"} aria-pressed={block.hidden}><EyeOff size={15} /></button>
                    <button type="button" onClick={() => setPage((current) => ({ ...current, blocks: current.blocks.filter((_, item) => item !== index) }))} aria-label="Remove section"><Trash2 size={16} /></button>
                  </div>
                </div>
                <div className="admin-block-fields">
                  <label>Heading<input value={block.title} onChange={(event) => updateBlock(index, { title: event.target.value })} placeholder="Section heading" /></label>
                  <label>Image URL<input value={block.image} onChange={(event) => updateBlock(index, { image: event.target.value })} placeholder="https://…" /></label>
                  <label className="admin-block-body">Body copy<textarea value={block.body} onChange={(event) => updateBlock(index, { body: event.target.value })} placeholder={block.type === "countdown" ? "End date, shown as text" : "Write the section copy"} /></label>
                  <div className="admin-block-subfields">
                    <label>Button label<input value={block.ctaLabel} onChange={(event) => updateBlock(index, { ctaLabel: event.target.value })} placeholder="Explore" /></label>
                    <label>Button link<input value={block.ctaHref} onChange={(event) => updateBlock(index, { ctaHref: event.target.value })} placeholder="/shop" /></label>
                  </div>
                  <label className="admin-block-upload">Upload image<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(event) => { const file = event.target.files?.[0]; if (file) void upload(index, file); }} /></label>
                </div>
              </article>
            )) : (
              <div className="admin-block-empty">
                <Plus size={24} />
                <h4>Start with a section</h4>
                <p>Choose a section below, then add your content and publish when ready.</p>
              </div>
            )}
          </div>

          <div className="admin-block-add">
            <div><p className="admin-kicker">BUILD YOUR PAGE</p><h3>Add a section</h3></div>
            <div className="admin-block-choice-grid">
              {choices.map((choice) => <button type="button" key={choice.type} onClick={() => add(choice.type)}><Plus size={15} />{choice.label}</button>)}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
