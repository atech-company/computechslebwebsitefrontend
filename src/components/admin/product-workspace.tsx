"use client";

/* eslint-disable @next/next/no-img-element */

import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronDown, ChevronUp, ExternalLink, GripVertical, ImagePlus, Plus, Star, Trash2, Upload } from "lucide-react";
import { ADMIN_PRODUCT_PAGE_SIZE, matchesProductSearch, paginateAdminProducts, type AdminProductPage } from "@/lib/admin/product-pagination";
import { reorderProductImages } from "@/lib/admin/product-gallery-order";
import type { AdminBrand } from "@/lib/admin/brands";
import type { AdminProduct, AdminProductCategory, AdminProductImage, CommerceId } from "@/lib/admin/commerce";

type ProductStatus = AdminProduct["status"];
type StockStatus = AdminProduct["stock_status"];
type CatalogVisibility = AdminProduct["catalog_visibility"];

type EditorProduct = {
  id?: CommerceId;
  slug?: string;
  permalink?: string;
  name: string;
  status: ProductStatus;
  featured: boolean;
  catalogVisibility: CatalogVisibility;
  description: string;
  shortDescription: string;
  sku: string;
  regularPrice: string;
  salePrice: string;
  manageStock: boolean;
  stockQuantity: number;
  stockStatus: StockStatus;
  weight: string;
  length: string;
  width: string;
  height: string;
  purchaseNote: string;
  categoryIds: CommerceId[];
  brandIds: number[];
  tagsText: string;
  images: AdminProductImage[];
};

function blankProduct(): EditorProduct {
  return {
    name: "",
    status: "draft",
    featured: false,
    catalogVisibility: "visible",
    description: "",
    shortDescription: "",
    sku: "",
    regularPrice: "",
    salePrice: "",
    manageStock: true,
    stockQuantity: 0,
    stockStatus: "outofstock",
    weight: "",
    length: "",
    width: "",
    height: "",
    purchaseNote: "",
    categoryIds: [],
    brandIds: [],
    tagsText: "",
    images: [],
  };
}

function editProduct(product: AdminProduct): EditorProduct {
  return {
    id: product.id,
    slug: product.slug,
    permalink: product.permalink,
    name: product.name,
    status: product.status || "draft",
    featured: Boolean(product.featured),
    catalogVisibility: product.catalog_visibility || "visible",
    description: product.description || "",
    shortDescription: product.short_description || "",
    sku: product.sku || "",
    regularPrice: product.regular_price || product.price || "",
    salePrice: product.sale_price || "",
    manageStock: Boolean(product.manage_stock),
    stockQuantity: product.stock_quantity ?? 0,
    stockStatus: product.backorders && product.backorders !== "no"
      ? "onbackorder"
      : product.stock_status || "outofstock",
    weight: product.weight || "",
    length: product.dimensions?.length || "",
    width: product.dimensions?.width || "",
    height: product.dimensions?.height || "",
    purchaseNote: product.purchase_note || "",
    categoryIds: (product.categories || []).map((category) => category.id),
    brandIds: (product.brands || []).map((brand) => brand.id),
    tagsText: (product.tags || []).map((tag) => tag.name).join(", "),
    images: product.images || [],
  };
}

export function ProductWorkspace({ initial, categories: initialCategories, brands: initialBrands, initialQuery = "", canDelete = false, initialPage }: { initial: AdminProduct[]; categories?: AdminProductCategory[]; brands?: AdminBrand[]; initialQuery?: string; canDelete?: boolean; initialPage?: AdminProductPage }) {
  const [products, setProducts] = useState(initial);
  const [editing, setEditing] = useState<EditorProduct | null>(null);
  const [editorOptions, setEditorOptions] = useState<{ categories: AdminProductCategory[]; brands?: AdminBrand[] } | null>(() => initialCategories === undefined ? null : { categories: initialCategories, brands: initialBrands });
  const [editorOptionsError, setEditorOptionsError] = useState("");
  const [editorOptionsRevision, setEditorOptionsRevision] = useState(0);
  const categories = editorOptions?.categories ?? [];
  const brands = editorOptions?.brands;
  const editorOptionsReady = editorOptions !== null;
  const [query, setQuery] = useState(initialQuery);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [deleting, setDeleting] = useState<CommerceId | null>(null);
  const [uploading, setUploading] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const dragImage = useRef<number | null>(null);
  const [dragOverImage, setDragOverImage] = useState<number | null>(null);
  const [selected, setSelected] = useState<Set<CommerceId>>(() => new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [page, setPage] = useState(initialPage?.page ?? 1);
  const [remotePage, setRemotePage] = useState(initialPage);
  const [refreshRevision, setRefreshRevision] = useState(0);
  const [loadedKey, setLoadedKey] = useState(() => JSON.stringify([initialPage?.page ?? 1, initialQuery.trim(), 0]));
  const [pageFailure, setPageFailure] = useState<{ key: string; message: string } | null>(null);
  const remotePagination = initialPage !== undefined;
  const normalizedQuery = query.trim();
  const requestKey = JSON.stringify([page, normalizedQuery, refreshRevision]);
  const pageError = pageFailure?.key === requestKey ? pageFailure.message : "";
  const pageLoading = remotePagination && loadedKey !== requestKey && !pageError;
  const isEditing = editing !== null;

  useEffect(() => {
    if (!isEditing || editorOptionsReady) return;
    const controller = new AbortController();
    async function loadOptions() {
      try {
        const response = await fetch("/api/admin/commerce/products?editor=1", { signal: controller.signal, cache: "no-store" });
        const result = await response.json() as { categories?: AdminProductCategory[]; brands?: AdminBrand[]; message?: string };
        if (!response.ok || !Array.isArray(result.categories)) throw new Error(result.message || "Could not load product options.");
        if (!controller.signal.aborted) {
          setEditorOptions({ categories: result.categories, brands: Array.isArray(result.brands) ? result.brands : undefined });
          setEditorOptionsError("");
        }
      } catch (error) {
        if (!controller.signal.aborted) setEditorOptionsError(error instanceof Error ? error.message : "Could not load product options.");
      }
    }
    void loadOptions();
    return () => controller.abort();
  }, [isEditing, editorOptionsReady, editorOptionsRevision]);

  useEffect(() => {
    if (!remotePagination || isEditing || loadedKey === requestKey) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams({ page: String(page), q: normalizedQuery });
        const response = await fetch(`/api/admin/commerce/products?${params}`, { signal: controller.signal, cache: "no-store" });
        const result = await response.json() as AdminProductPage & { message?: string };
        if (!response.ok || !Array.isArray(result.products)) throw new Error(result.message || "Could not load products.");
        if (controller.signal.aborted) return;
        setProducts(result.products);
        setRemotePage(result);
        setPage(result.page);
        setLoadedKey(JSON.stringify([result.page, normalizedQuery, refreshRevision]));
        setPageFailure(null);
      } catch (error) {
        if (!controller.signal.aborted) setPageFailure({ key: requestKey, message: error instanceof Error ? error.message : "Could not load products." });
      }
    }, JSON.parse(loadedKey)[1] !== normalizedQuery ? 250 : 0);
    return () => { window.clearTimeout(timeout); controller.abort(); };
  }, [remotePagination, isEditing, loadedKey, requestKey, page, normalizedQuery, refreshRevision]);

  const localPage = useMemo(() => paginateAdminProducts(products.filter((item) => matchesProductSearch(item, query)), page), [products, query, page]);
  const pageInfo = remotePage ?? localPage;
  const visible = pageLoading || pageError ? [] : remotePagination ? products : localPage.products;
  const pageStart = visible.length ? (pageInfo.page - 1) * ADMIN_PRODUCT_PAGE_SIZE + 1 : 0;
  const pageEnd = visible.length ? pageStart + visible.length - 1 : 0;
  const visibleSelected = visible.filter((item) => selected.has(item.id)).length;
  const allVisibleSelected = visible.length > 0 && visibleSelected === visible.length;
  const deletionBusy = bulkDeleting || deleting !== null;
  const listBusy = deletionBusy || pageLoading || Boolean(pageError);

  function toggleSelected(id: CommerceId, checked: boolean) {
    setSelected((current) => {
      const next = new Set(current);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function toggleVisible(checked: boolean) {
    setSelected((current) => {
      const next = new Set(current);
      for (const item of visible) {
        if (checked) next.add(item.id);
        else next.delete(item.id);
      }
      return next;
    });
  }

  function canLeaveEditor() {
    if (pending || uploading) return false;
    if (!editing) return true;
    const saved = editing.id !== undefined ? products.find((item) => item.id === editing.id) : undefined;
    const baseline = saved ? editProduct(saved) : blankProduct();
    return JSON.stringify(editing) === JSON.stringify(baseline) && !imageUrl.trim()
      || window.confirm("Discard unsaved product changes?");
  }

  function openNewProduct() {
    if (deletionBusy || !canLeaveEditor()) return;
    setEditing(blankProduct());
    setImageUrl("");
    setMessage("");
  }

  function update(patch: Partial<EditorProduct>) {
    setEditing((current) => current ? { ...current, ...patch } : current);
  }

  async function save(statusOverride?: ProductStatus) {
    if (!editing || pending || uploading || !editorOptionsReady) return;
    if (editing.name.trim().length < 2) return setMessage("Add a product title.");
    if (!/^\d+(\.\d{1,2})?$/.test(editing.regularPrice)) return setMessage("Add a valid regular price.");

    setPending(true);
    setMessage("");
    const status = statusOverride || editing.status;
    const body = {
      id: editing.id,
      name: editing.name.trim(),
      status,
      featured: editing.featured,
      catalog_visibility: editing.catalogVisibility,
      description: editing.description || undefined,
      short_description: editing.shortDescription || undefined,
      sku: editing.sku.trim() || undefined,
      regular_price: editing.regularPrice,
      sale_price: editing.salePrice || undefined,
      manage_stock: editing.manageStock,
      stock_quantity: editing.manageStock ? editing.stockQuantity : null,
      stock_status: editing.manageStock ? (editing.stockQuantity > 0 ? "instock" : editing.stockStatus) : editing.stockStatus,
      backorders: editing.stockStatus === "onbackorder" ? "notify" : "no",
      weight: editing.weight || undefined,
      dimensions: { length: editing.length || "", width: editing.width || "", height: editing.height || "" },
      purchase_note: editing.purchaseNote || undefined,
      categories: editing.categoryIds.map((id) => ({ id })),
      ...(brands ? { brands: editing.brandIds.map((id) => ({ id })) } : {}),
      tags: editing.tagsText.split(",").map((name) => name.trim()).filter(Boolean).map((name) => ({ name })),
      images: editing.images,
    };
    try {
      const response = await fetch("/api/admin/commerce/products", {
        method: editing.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json() as { product?: AdminProduct; message?: string };
      if (!response.ok || !data.product) return setMessage(data.message || "Could not save product.");

      const wasNew = !editing.id;
      setProducts((items) => wasNew ? [data.product!, ...items] : items.map((item) => item.id === data.product!.id ? data.product! : item));
      setEditing(editProduct(data.product));
      if (remotePagination) {
        if (wasNew) setPage(1);
        setRefreshRevision((value) => value + 1);
      }
      setMessage(status === "publish" ? (wasNew ? "Product published in WooCommerce." : "Product changes published.") : "Product saved as a draft.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save product.");
    } finally {
      setPending(false);
    }
  }

  async function uploadImages(event: ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(event.target.files || []);
    event.target.value = "";
    if (!selectedFiles.length || !editing || pending || uploading) return;
    const availableSlots = Math.max(0, 30 - editing.images.length);
    const files = selectedFiles.slice(0, availableSlots);
    if (!files.length) return setMessage("A product can contain up to 30 images.");
    setUploading(true);
    setMessage(`Uploading ${files.length} image${files.length === 1 ? "" : "s"}…`);
    const uploaded: AdminProductImage[] = [];
    const failures: string[] = [];
    const concurrency = 3;

    for (let start = 0; start < files.length; start += concurrency) {
      const batch = files.slice(start, start + concurrency);
      const results = await Promise.all(batch.map(async (file) => {
        try {
          const form = new FormData();
          form.append("image", file);
          const response = await fetch("/api/admin/commerce/products/images", { method: "POST", body: form });
          const data = await response.json() as { image?: AdminProductImage; message?: string };
          if (!response.ok || !data.image) throw new Error(data.message || `Could not upload ${file.name}.`);
          return { image: data.image };
        } catch (error) {
          return { error: error instanceof Error ? error.message : `Could not upload ${file.name}.` };
        }
      }));
      for (const result of results) {
        if (result.image) uploaded.push(result.image);
        else if (result.error) failures.push(result.error);
      }
      setMessage(`Uploaded ${uploaded.length} of ${files.length}…`);
    }

    if (uploaded.length) setEditing((current) => current ? { ...current, images: [...current.images, ...uploaded] } : current);
    setUploading(false);
    if (failures.length) {
      setMessage(`${uploaded.length} uploaded; ${failures.length} failed. ${failures[0]}`);
    } else {
      const skipped = selectedFiles.length - files.length;
      setMessage(`${uploaded.length} image${uploaded.length === 1 ? "" : "s"} uploaded${skipped ? `; ${skipped} skipped because the 30-image limit was reached` : ""}. Save the product to keep them.`);
    }
  }

  function addImageUrl() {
    if (!editing || pending || uploading) return;
    if (editing.images.length >= 30) return setMessage("A product can contain up to 30 images.");
    try {
      const url = new URL(imageUrl.trim());
      if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("Invalid image URL");
      const src = url.toString();
      update({ images: [...editing.images, { src, alt: editing.name }] });
      setImageUrl("");
    } catch {
      setMessage("Enter a complete image URL beginning with http:// or https://.");
    }
  }

  function moveImage(from: number, to: number) {
    if (pending || uploading) return;
    setEditing((current) => current ? { ...current, images: reorderProductImages(current.images, from, to) } : current);
  }

  function resetImageDrag() {
    dragImage.current = null;
    setDragOverImage(null);
  }

  async function deleteProduct(id: CommerceId) {
    const response = await fetch("/api/admin/commerce/products", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    const data = await response.json().catch(() => ({})) as { message?: string; warnings?: string[]; storefrontVerified?: boolean };
    if (!response.ok) throw new Error(data.message || "Could not delete product.");
    setProducts((items) => items.filter((item) => item.id !== id));
    toggleSelected(id, false);
    return { warnings: data.warnings ?? [], storefrontVerified: data.storefrontVerified === true };
  }

  async function remove(product: AdminProduct) {
    if (!canDelete || deletionBusy) return;
    if (!window.confirm(`Delete “${product.name}” from the selected catalog provider? This cannot be undone.`)) return;
    setDeleting(product.id);
    try {
      const result = await deleteProduct(product.id);
      setMessage(result.warnings.length ? `Product deleted. ${result.warnings.join(" ")}` : result.storefrontVerified ? "Product deleted and absence verified in the public catalog." : "Product deleted.");
      if (remotePagination) setRefreshRevision((value) => value + 1);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not delete product.");
    } finally {
      setDeleting(null);
    }
  }

  async function removeSelected() {
    if (!canDelete || deletionBusy || !selected.size) return;
    const ids = Array.from(selected);
    if (!ids.length || !window.confirm(`Permanently delete ${ids.length} selected product(s), including selections from other pages and searches? This cannot be undone.`)) return;
    setBulkDeleting(true);
    let deleted = 0;
    const failures: string[] = [];
    const warnings = new Set<string>();
    try {
      for (const id of ids) {
        try {
          const result = await deleteProduct(id);
          for (const warning of result.warnings) warnings.add(warning);
          deleted++;
        } catch (error) {
          failures.push(error instanceof Error ? error.message : "Could not delete product.");
        }
      }
      setMessage(`${deleted} product(s) deleted.${failures.length ? ` ${failures.length} failed; failed products remain selected. ${failures[0]}` : ""}${warnings.size ? ` ${Array.from(warnings).join(" ")}` : ""}`);
    } finally {
      setBulkDeleting(false);
      if (remotePagination && deleted) setRefreshRevision((value) => value + 1);
    }
  }

  if (editing) {
    return (
      <form className="admin-product-editor" onSubmit={(event: FormEvent<HTMLFormElement>) => { event.preventDefault(); void save(); }}>
        <div className="admin-product-editor-head">
          <div>
            <button type="button" className="admin-product-back" disabled={pending || uploading} onClick={() => { if (canLeaveEditor()) { setEditing(null); setImageUrl(""); setMessage(""); if (initialCategories === undefined) { setEditorOptions(null); setEditorOptionsError(""); } } }}><ArrowLeft size={16}/> Products</button>
            <div className="admin-product-heading"><h2>{editing.id ? editing.name : "Add product"}</h2>{editing.id ? <span className={`admin-status ${editing.status === "publish" ? "instock" : ""}`}>{editing.status === "publish" ? "Active" : editing.status}</span> : null}</div>
          </div>
          <div className="admin-product-actions">
            <button type="button" className="admin-quiet" disabled={pending || uploading} onClick={openNewProduct}><Plus size={15}/> Add new product</button>
            {editing.id && editing.slug ? <a className="admin-quiet" href={editing.permalink || `/en/product/${editing.slug}`} target="_blank" rel="noreferrer">View <ExternalLink size={14}/></a> : null}
            <button type="button" className="admin-quiet" disabled={pending || uploading || !editorOptionsReady} onClick={() => void save("draft")}>Save draft</button>
            <button className="admin-primary" disabled={pending || uploading || !editorOptionsReady}>{pending ? "Saving…" : editing.status === "publish" ? (editing.id ? "Save changes" : "Publish") : "Save product"}</button>
          </div>
        </div>

        {message ? <p className="admin-feedback admin-product-feedback">{message}</p> : null}
        {!editorOptionsReady ? <div className="admin-panel mb-4" role={editorOptionsError ? "alert" : "status"}>{editorOptionsError ? <><p>Product options could not load: {editorOptionsError}</p><button type="button" className="admin-quiet mt-2" onClick={() => { setEditorOptionsError(""); setEditorOptionsRevision((value) => value + 1); }}>Retry</button></> : <p>Loading category and brand options… You can edit other fields while they load.</p>}<p className="text-sm opacity-75">Save becomes available once category options load.</p></div> : null}

        <div className="admin-product-layout">
          <div className="admin-product-main">
            <section className="admin-panel admin-product-section">
              <label>Title<input className="admin-input" required value={editing.name} onChange={(event) => update({ name: event.target.value })} placeholder="Short sleeve t-shirt"/></label>
              <label>Description <small>Full product details shown lower on the product page.</small><textarea className="admin-input admin-rich-text" value={editing.description} onChange={(event) => update({ description: event.target.value })} placeholder="Describe materials, features, specifications, and what is included."/></label>
              <label>Short description <small>Quick summary shown near the price and Add to cart button.</small><textarea className="admin-input admin-short-text" value={editing.shortDescription} onChange={(event) => update({ shortDescription: event.target.value })} placeholder="The most important product benefits in a few lines."/></label>
            </section>

            <section className="admin-panel admin-product-section">
              <div className="admin-section-title"><div><h2>Media</h2><p>Drag images to arrange the gallery, or choose a position. Image 1 is the storefront cover. Save the product to apply the order.</p></div><label className="admin-quiet admin-upload-button"><Upload size={14}/>{uploading ? "Uploading…" : "Upload images"}<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple disabled={pending || uploading || editing.images.length >= 30} onChange={(event) => void uploadImages(event)}/></label></div>
              {editing.images.length ? (
                <div className="admin-product-media-grid admin-gallery-sortable">
                  {editing.images.map((image, index) => (
                    <article
                      key={`${image.id ?? image.src}-${index}`}
                      className={`${index === 0 ? "is-cover" : ""}${dragOverImage === index ? " is-drop-target" : ""}`}
                      onDragOver={(event) => {
                        if (dragImage.current === null || pending || uploading) return;
                        event.preventDefault();
                        event.dataTransfer.dropEffect = "move";
                        setDragOverImage(index);
                      }}
                      onDrop={(event) => {
                        if (dragImage.current === null) return;
                        event.preventDefault();
                        moveImage(dragImage.current, index);
                        resetImageDrag();
                      }}
                    >
                      <div className="admin-gallery-image-top">
                        <span className="admin-gallery-position">{index === 0 ? "1 · Cover" : `Image ${index + 1}`}</span>
                        <button
                          type="button"
                          className="admin-gallery-grip"
                          draggable={!pending && !uploading}
                          disabled={pending || uploading}
                          aria-label={`Drag image ${index + 1} to reorder`}
                          title="Drag to reorder"
                          onDragStart={(event) => {
                            if (pending || uploading) { event.preventDefault(); return; }
                            dragImage.current = index;
                            event.dataTransfer.effectAllowed = "move";
                            event.dataTransfer.setData("text/plain", String(index));
                            const preview = event.currentTarget.closest("article")?.querySelector("img");
                            if (preview?.complete) event.dataTransfer.setDragImage(preview, 30, 30);
                          }}
                          onDragEnd={resetImageDrag}
                        ><GripVertical size={18}/></button>
                      </div>
                      <img loading={index === 0 ? "eager" : "lazy"} decoding="async" draggable={false} src={image.src} alt={image.alt || editing.name}/>
                      <div className="admin-product-media-meta">
                        <span>{index === 0 ? "Main image" : "Gallery image"}</span>
                        <div>
                          <button type="button" title="Move earlier" aria-label={`Move image ${index + 1} earlier`} disabled={pending || uploading || index === 0} onClick={() => moveImage(index, index - 1)}><ChevronUp size={14}/></button>
                          <button type="button" title="Move later" aria-label={`Move image ${index + 1} later`} disabled={pending || uploading || index === editing.images.length - 1} onClick={() => moveImage(index, index + 1)}><ChevronDown size={14}/></button>
                          <button type="button" title="Remove from gallery" aria-label={`Remove image ${index + 1}`} disabled={pending || uploading} onClick={() => { resetImageDrag(); update({ images: editing.images.filter((_, item) => item !== index) }); }}><Trash2 size={14}/></button>
                        </div>
                      </div>
                      <button type="button" className="admin-gallery-cover-button" disabled={pending || uploading || index === 0} onClick={() => moveImage(index, 0)}><Star size={13}/>{index === 0 ? "Current cover" : "Set as cover"}</button>
                      <label className="admin-gallery-order-label">Position
                        <select className="admin-input" aria-label={`Position of image ${index + 1}`} value={index} disabled={pending || uploading} onChange={(event) => moveImage(index, Number(event.target.value))}>
                          {editing.images.map((_, position) => <option key={position} value={position}>{position === 0 ? "1 — Cover" : position + 1}</option>)}
                        </select>
                      </label>
                      <input className="admin-input" aria-label={`Alt text for image ${index + 1}`} disabled={pending || uploading} value={image.alt || ""} onChange={(event) => update({ images: editing.images.map((item, itemIndex) => itemIndex === index ? { ...item, alt: event.target.value } : item) })} placeholder="Alt text"/>
                    </article>
                  ))}
                </div>
              ) : <label className="admin-product-dropzone"><ImagePlus size={30}/><b>Add product images</b><span>JPG, PNG, WebP, or AVIF · maximum 8 MB each</span><input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple disabled={pending || uploading} onChange={(event) => void uploadImages(event)}/></label>}
              <p className="admin-gallery-help" aria-live="polite">{editing.images.length} / 30 images. Changes are applied when you save the product.</p>
              <div className="admin-image-url"><input className="admin-input" type="url" value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} placeholder="Or paste an image URL" disabled={pending || uploading || editing.images.length >= 30}/><button type="button" className="admin-quiet" disabled={pending || uploading || editing.images.length >= 30} onClick={addImageUrl}><Plus size={14}/> Add URL</button></div>
            </section>

            <section className="admin-panel admin-product-section">
              <h2>Pricing</h2>
              <div className="admin-product-fields two"><label>Regular price ($)<input className="admin-input" required inputMode="decimal" value={editing.regularPrice} onChange={(event) => update({ regularPrice: event.target.value })} placeholder="0.00"/></label><label>Sale price ($)<input className="admin-input" inputMode="decimal" value={editing.salePrice} onChange={(event) => update({ salePrice: event.target.value })} placeholder="Optional"/></label></div>
            </section>

            <section className="admin-panel admin-product-section">
              <h2>Inventory</h2>
              <label>SKU<input className="admin-input" value={editing.sku} onChange={(event) => update({ sku: event.target.value })} placeholder="Example: LAPTOP-001"/></label>
              <label className="admin-check-row"><input type="checkbox" checked={editing.manageStock} onChange={(event) => update({ manageStock: event.target.checked })}/><span><b>Track quantity</b><small>Use quantity to control stock and pre-order availability.</small></span></label>
              {editing.manageStock ? <div className="admin-product-fields two"><label>Quantity<input className="admin-input" type="number" min="0" value={editing.stockQuantity} onChange={(event) => update({ stockQuantity: Math.max(0, Number(event.target.value)) })}/></label><label>When quantity reaches zero<select className="admin-input" value={editing.stockStatus} onChange={(event) => update({ stockStatus: event.target.value as StockStatus })}><option value="outofstock">Out of stock</option><option value="onbackorder">Allow backorders · show Pre-order</option><option value="instock">Keep in stock</option></select></label></div> : <label>Stock status<select className="admin-input" value={editing.stockStatus} onChange={(event) => update({ stockStatus: event.target.value as StockStatus })}><option value="instock">In stock</option><option value="outofstock">Out of stock</option><option value="onbackorder">On backorder · show Pre-order</option></select></label>}
            </section>

            <section className="admin-panel admin-product-section">
              <h2>Shipping</h2>
              <div className="admin-product-fields four"><label>Weight (kg)<input className="admin-input" inputMode="decimal" value={editing.weight} onChange={(event) => update({ weight: event.target.value })}/></label><label>Length (cm)<input className="admin-input" inputMode="decimal" value={editing.length} onChange={(event) => update({ length: event.target.value })}/></label><label>Width (cm)<input className="admin-input" inputMode="decimal" value={editing.width} onChange={(event) => update({ width: event.target.value })}/></label><label>Height (cm)<input className="admin-input" inputMode="decimal" value={editing.height} onChange={(event) => update({ height: event.target.value })}/></label></div>
              <label>Purchase note<textarea className="admin-input admin-short-text" value={editing.purchaseNote} onChange={(event) => update({ purchaseNote: event.target.value })} placeholder="Optional note sent to the customer after purchase."/></label>
            </section>
          </div>

          <aside className="admin-product-side">
            <section className="admin-panel admin-product-section">
              <h2>Status</h2>
              <label>Product status<select className="admin-input" value={editing.status} onChange={(event) => update({ status: event.target.value as ProductStatus })}><option value="draft">Draft</option><option value="publish">Active</option><option value="pending">Pending review</option><option value="private">Private</option></select></label>
              <label>Catalog visibility<select className="admin-input" value={editing.catalogVisibility} onChange={(event) => update({ catalogVisibility: event.target.value as CatalogVisibility })}><option value="visible">Shop and search</option><option value="catalog">Shop only</option><option value="search">Search only</option><option value="hidden">Hidden</option></select></label>
              <label className="admin-check-row"><input type="checkbox" checked={editing.featured} onChange={(event) => update({ featured: event.target.checked })}/><span><b>Featured product</b><small>Highlight this product in featured catalog sections.</small></span></label>
            </section>

            <section className="admin-panel admin-product-section">
              <h2>Product organization</h2>
              <div className="flex items-center justify-between gap-2"><b className="text-sm">Product brands</b><Link href="/admin/brands" className="admin-quiet">Manage brands</Link></div>
              {!editorOptionsReady ? <p className="admin-empty">Waiting for product options…</p> : brands ? <div className="admin-product-category-list">{brands.length ? brands.map((brand) => <label key={brand.id} className="admin-check-row compact"><input type="checkbox" checked={editing.brandIds.includes(brand.id)} onChange={(event) => update({ brandIds: event.target.checked ? [...editing.brandIds, brand.id] : editing.brandIds.filter((id) => id !== brand.id) })}/><span><b>{brand.name}</b></span></label>) : <p className="admin-empty">Add a brand in the Brands workspace first.</p>}</div> : <p className="admin-empty">Brand management is unavailable for this provider or could not load. Existing assignments will not be changed.</p>}
              <h3 className="text-sm font-semibold">Categories</h3>
              <div className="admin-product-category-list">{!editorOptionsReady ? <p className="admin-empty">Waiting for category options…</p> : categories.length ? categories.map((category) => <label key={category.id} className="admin-check-row compact"><input type="checkbox" checked={editing.categoryIds.includes(category.id)} onChange={(event) => update({ categoryIds: event.target.checked ? [...editing.categoryIds, category.id] : editing.categoryIds.filter((id) => id !== category.id) })}/><span><b>{category.name}</b></span></label>) : <p className="admin-empty">No WooCommerce categories found.</p>}</div>
              <label>Tags <small>Separate tags with commas.</small><input className="admin-input" value={editing.tagsText} onChange={(event) => update({ tagsText: event.target.value })} placeholder="Laptop, Gaming, New arrival"/></label>
            </section>
          </aside>
        </div>
      </form>
    );
  }

  return (
    <div className="admin-content space-y-5">
      <div className="flex justify-end"><button type="button" className="admin-primary" disabled={deletionBusy} onClick={openNewProduct}><Plus size={15}/> Add new product</button></div>
      {message ? <p className="admin-feedback">{message}</p> : null}
      <div className="admin-panel overflow-hidden">
        <div className="admin-section-title"><div><p className="admin-kicker">WOOCOMMERCE CATALOG</p><h2>Products</h2></div><span>{pageLoading ? "Loading…" : pageError ? "Unavailable" : `${pageStart}–${pageEnd}${pageInfo.total !== null ? ` of ${pageInfo.total}` : ""} shown`}</span></div>
        <div className="admin-workspace-tools"><input className="admin-input" value={query} maxLength={180} disabled={deletionBusy} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search products"/></div>
        <div className="admin-workspace-tools admin-product-selection-tools">
          <label className="admin-check">
            <input type="checkbox" aria-label="Select all products on this page" checked={allVisibleSelected} ref={(input) => { if (input) input.indeterminate = visibleSelected > 0 && !allVisibleSelected; }} disabled={!visible.length || listBusy} onChange={(event) => toggleVisible(event.target.checked)}/>
            Select all on page
          </label>
          <span aria-live="polite">{selected.size} selected</span>
          {selected.size > 0 ? <button type="button" className="admin-quiet" disabled={deletionBusy} onClick={() => setSelected(new Set())}>Clear selection</button> : null}
          {canDelete && selected.size > 0 ? <button type="button" className="admin-danger" disabled={listBusy} onClick={() => void removeSelected()}>{bulkDeleting ? "Deleting…" : `Delete selected (${selected.size})`}</button> : null}
        </div>
        <div className="admin-table admin-products-table admin-products-rich">{visible.map((item) => <div key={item.id} data-selected={selected.has(item.id)}><div className="admin-product-select-cell"><input type="checkbox" aria-label={`Select ${item.name}`} checked={selected.has(item.id)} disabled={deletionBusy} onChange={(event) => toggleSelected(item.id, event.target.checked)}/><img loading="lazy" decoding="async" src={item.images?.[0]?.src || "/logo.png"} alt=""/></div><div><b>{item.name}</b><span>{item.sku || `WooCommerce #${item.id}`}</span>{item.brands?.length ? <span>{item.brands.map((brand) => brand.name).join(", ")}</span> : null}</div><span className={`admin-status ${item.status === "publish" ? "instock" : ""}`}>{item.status === "publish" ? "Active" : item.status}</span><span className={`admin-status ${item.stock_status}`}>{item.stock_status}</span><strong>$ {item.price || item.regular_price || "0.00"}</strong><div className="admin-row-actions"><button type="button" className="admin-quiet" disabled={deletionBusy} onClick={() => { setEditing(editProduct(item)); setImageUrl(""); setMessage(""); }}>Edit</button>{canDelete ? <button type="button" className="admin-danger" disabled={deletionBusy} onClick={() => void remove(item)}>{deleting === item.id ? "Deleting" : "Delete"}</button> : null}</div></div>)}</div>
        {pageLoading ? <p className="admin-empty" role="status">Loading products…</p> : pageError ? (
          <div className="admin-product-page-error" role="alert"><p>{pageError}</p><button type="button" className="admin-quiet" onClick={() => setRefreshRevision((value) => value + 1)}>Retry</button></div>
        ) : !visible.length ? <p className="admin-empty">No products match your search.</p> : null}
        <nav className="admin-product-pagination" aria-label="Product list pages">
          <span>15 products per page</span>
          <div>
            <button type="button" className="admin-quiet" disabled={deletionBusy || pageLoading || pageInfo.page <= 1} onClick={() => setPage(Math.max(1, pageInfo.page - 1))}>Previous</button>
            <span aria-live="polite">Page {pageInfo.page}{pageInfo.totalPages !== null ? ` of ${pageInfo.totalPages}` : ""}</span>
            <button type="button" className="admin-quiet" disabled={listBusy || !pageInfo.hasNext} onClick={() => setPage(pageInfo.page + 1)}>Next</button>
          </div>
        </nav>
      </div>
    </div>
  );
}
