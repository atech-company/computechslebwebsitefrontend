"use client";
/* eslint-disable @next/next/no-img-element */
import { useState, type FormEvent, type ChangeEvent } from "react";
import type { AdminBrand } from "@/lib/admin/brands";
import type { AdminProduct } from "@/lib/admin/commerce";

const empty = { id: undefined as number | undefined, name: "", description: "", image: undefined as { id: number; src: string } | undefined };
const endpoint = "/api/admin/commerce/brands";

export function BrandWorkspace({ initial }: { initial: AdminBrand[] }) {
  const [brands, setBrands] = useState(initial);
  const [form, setForm] = useState(empty);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [selection, setSelection] = useState<Record<string, number[]>>({});
  const [searched, setSearched] = useState(false);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch(endpoint, { method: form.id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: form.id, name: form.name, description: form.description, ...(form.image ? { image: { id: form.image.id } } : {}) }) });
      const data = await response.json();
      if (!response.ok || !data.brand) throw new Error(data.message || "Could not save brand.");
      const saved = data.brand as AdminBrand;
      setBrands((items) => [...items.filter((item) => item.id !== saved.id), saved].sort((a,b) => a.name.localeCompare(b.name)));
      setForm(empty); setMessage("Brand saved. It is available on Shop by Brands.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not save brand."); }
    finally { setBusy(false); }
  }
  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = "";
    if (!file || busy) return;
    setBusy(true); setMessage("");
    try {
      const data = new FormData(); data.append("image", file);
      const response = await fetch("/api/admin/commerce/products/images", { method: "POST", body: data });
      const result = await response.json();
      if (!response.ok || !result.image) throw new Error(result.message || "Upload failed.");
      if (typeof result.image.id !== "number") throw new Error("Brand logos require a WordPress media attachment. Configure WordPress media credentials in Settings.");
      setForm((current) => ({ ...current, image: { id: result.image.id, src: result.image.src } }));
    } catch (error) { setMessage(error instanceof Error ? error.message : "Upload failed."); }
    finally { setBusy(false); }
  }
  async function search(event: FormEvent) {
    event.preventDefault();
    if (query.trim().length < 2 || busy) return;
    setBusy(true); setMessage(""); setSearched(false);
    try {
      const response = await fetch(endpoint + "?q=" + encodeURIComponent(query.trim()));
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Product search failed.");
      const items = result.products as AdminProduct[];
      setProducts(items);
      setSelection(Object.fromEntries(items.map((item) => [String(item.id), (item.brands || []).map((brand) => brand.id)])));
      setSearched(true);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Product search failed."); }
    finally { setBusy(false); }
  }
  async function assign(product: AdminProduct) {
    const ids = selection[String(product.id)] || [];
    if (typeof product.id !== "number" || !ids.length || busy) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch(endpoint, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId: product.id, brandIds: ids }) });
      const result = await response.json();
      if (!response.ok || !result.product) throw new Error(result.message || "Could not assign brand.");
      setProducts((items) => items.map((item) => item.id === product.id ? result.product : item));
      setMessage("Brands saved for " + product.name);
      const refreshed = await fetch(endpoint);
      if (refreshed.ok) setBrands((await refreshed.json()).brands);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not assign brand."); }
    finally { setBusy(false); }
  }

  return <div className="admin-content space-y-5">
    <section className="admin-panel">
      <div className="admin-section-title"><div><p className="admin-kicker">PRODUCT CATALOG</p><h2>Brands</h2></div><a href="/en/brands" target="_blank" rel="noreferrer" className="admin-quiet">View Shop by Brands</a></div>
      <p className="admin-empty">Manage manufacturers and assign products. Brands use the same WooCommerce catalog as the storefront.</p>
      {message ? <p role="status" className="admin-feedback mt-4">{message}</p> : null}
    </section>
    <div className="admin-split">
      <form onSubmit={save} className="admin-panel admin-form">
        <h2 className="text-lg font-semibold">{form.id ? "Edit brand" : "Add brand"}</h2>
        <label>Name<input className="admin-input" value={form.name} required minLength={2} maxLength={100} placeholder="e.g. Lenovo" onChange={(e) => setForm({ ...form, name: e.target.value })}/></label>
        <label>Description<textarea className="admin-input min-h-24" value={form.description} maxLength={2000} onChange={(e) => setForm({ ...form, description: e.target.value })}/></label>
        <label>Brand logo (optional)<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={busy} className="admin-input" onChange={(e) => void upload(e)}/></label>
        {form.image ? <img src={form.image.src} alt="Logo preview" className="h-24 w-36 rounded-xl bg-white object-contain p-2"/> : null}
        <div className="flex flex-wrap gap-2"><button className="admin-primary" disabled={busy}>{form.id ? "Save changes" : "Add brand"}</button>{form.id ? <button className="admin-quiet" type="button" onClick={() => setForm(empty)}>Cancel</button> : null}</div>
      </form>
      <section className="admin-panel"><div className="admin-section-title"><h2>All brands</h2><span>{brands.length}</span></div><div className="grid gap-2">
        {brands.map((brand) => <div key={brand.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-700 p-3">
          <div className="grid h-12 w-16 shrink-0 place-items-center rounded-lg bg-white p-1 text-slate-900">{brand.image?.src ? <img src={brand.image.src} alt="" className="h-full w-full object-contain"/> : <b>{brand.name.slice(0,2)}</b>}</div>
          <div className="min-w-0 flex-1"><b>{brand.name}</b><p className="text-xs text-slate-400">{brand.count} products · /{brand.slug}</p></div>
          <button className="admin-quiet" disabled={busy} onClick={() => setForm({ id: brand.id, name: brand.name, description: brand.description || "", image: brand.image?.id && brand.image.src ? { id: brand.image.id, src: brand.image.src } : undefined })}>Edit</button>
        </div>)}
        {!brands.length ? <p className="admin-empty">Add your first brand.</p> : null}
      </div></section>
    </div>
    <section className="admin-panel">
      <div className="admin-section-title"><div><h2>Assign brands to products</h2><p className="admin-empty">Search by laptop name or model, select its actual brands, and save. Existing assignments are preselected.</p></div></div>
      <form className="flex flex-wrap gap-2" onSubmit={search}><input className="admin-input flex-1" value={query} onChange={(e) => setQuery(e.target.value)} minLength={2} maxLength={100} required placeholder="Search catalog, e.g. ThinkPad"/><button className="admin-primary" disabled={busy}>Search</button></form>
      <div className="mt-4 grid gap-3">{products.map((product) => <article key={product.id} className="rounded-xl border border-slate-700 p-4"><h3 className="font-semibold">{product.name}</h3><p className="text-xs text-slate-400">{product.sku || product.id}</p><div className="my-3 flex flex-wrap gap-2">{brands.map((brand) => <label key={brand.id} className="admin-check-row compact"><input type="checkbox" checked={(selection[String(product.id)] || []).includes(brand.id)} onChange={(e) => setSelection((current) => ({ ...current, [String(product.id)]: e.target.checked ? [...(current[String(product.id)] || []), brand.id] : (current[String(product.id)] || []).filter((id) => id !== brand.id) }))}/><span>{brand.name}</span></label>)}</div><button type="button" className="admin-primary" disabled={busy || !(selection[String(product.id)] || []).length} onClick={() => void assign(product)}>Save assigned brands</button></article>)}</div>
      {searched && !products.length ? <p className="admin-empty mt-4">No products found.</p> : null}
    </section>
  </div>;
}
