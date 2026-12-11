"use client";

import { FormEvent, useState } from "react";
import type { AdminCoupon } from "@/lib/admin/commerce";

type CouponForm = {
  id?: number;
  code: string;
  amount: string;
  discount_type: "percent" | "fixed_cart" | "fixed_product";
  description: string;
};

const blank: CouponForm = {
  code: "",
  amount: "",
  discount_type: "percent",
  description: "",
};

export function CouponWorkspace({ initial }: { initial: AdminCoupon[] }) {
  const [coupons, setCoupons] = useState(initial);
  const [form, setForm] = useState<CouponForm>(blank);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [deleting, setDeleting] = useState<number | null>(null);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage("");
    const response = await fetch("/api/admin/commerce/coupons", {
      method: form.id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await response.json() as { coupon?: AdminCoupon; message?: string };
    setPending(false);
    if (!response.ok || !data.coupon) {
      setMessage(data.message || "Could not save coupon.");
      return;
    }
    setCoupons((items) =>
      form.id
        ? items.map((item) => item.id === data.coupon!.id ? data.coupon! : item)
        : [data.coupon!, ...items],
    );
    setMessage(form.id ? "Discount updated." : "Discount created.");
    setForm(blank);
  }

  async function remove(coupon: AdminCoupon) {
    if (!window.confirm(`Delete discount “${coupon.code}”? This cannot be undone.`)) return;
    setDeleting(coupon.id);
    setMessage("");
    const response = await fetch("/api/admin/commerce/coupons", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: coupon.id }),
    });
    const data = await response.json() as { message?: string };
    setDeleting(null);
    if (!response.ok) {
      setMessage(data.message || "Could not delete discount.");
      return;
    }
    setCoupons((items) => items.filter((item) => item.id !== coupon.id));
    if (form.id === coupon.id) setForm(blank);
    setMessage("Discount deleted.");
  }

  function edit(coupon: AdminCoupon) {
    setForm({
      id: coupon.id,
      code: coupon.code,
      amount: coupon.amount,
      discount_type: coupon.discount_type as CouponForm["discount_type"],
      description: coupon.description || "",
    });
    setMessage("");
  }

  return (
    <div className="admin-content space-y-5">
      <form className="admin-panel grid gap-3 md:grid-cols-4" onSubmit={save}>
        <div className="admin-section-title md:col-span-4">
          <div>
            <p className="admin-kicker">{form.id ? "EDIT DISCOUNT" : "NEW DISCOUNT"}</p>
            <h2>{form.id ? form.code : "Create discount"}</h2>
          </div>
          {form.id ? <button className="admin-quiet" type="button" onClick={() => setForm(blank)}>Cancel</button> : null}
        </div>
        <input className="admin-input" required placeholder="Discount code" value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} />
        <input className="admin-input" required inputMode="decimal" placeholder="Amount" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} />
        <select className="admin-input" value={form.discount_type} onChange={(event) => setForm({ ...form, discount_type: event.target.value as CouponForm["discount_type"] })}>
          <option value="percent">Percentage</option>
          <option value="fixed_cart">Fixed cart amount</option>
          <option value="fixed_product">Fixed product amount</option>
        </select>
        <button className="admin-primary" disabled={pending}>{pending ? "Saving…" : form.id ? "Save changes" : "Create discount"}</button>
        <input className="admin-input md:col-span-4" placeholder="Internal description (optional)" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
      </form>

      {message ? <p className="admin-feedback">{message}</p> : null}

      <section className="admin-panel">
        <div className="admin-section-title">
          <div><p className="admin-kicker">PROMOTIONS</p><h2>Discounts</h2></div>
          <span>{coupons.length} total</span>
        </div>
        <div className="admin-table admin-orders-table">
          {coupons.map((coupon) => (
            <div key={coupon.id}>
              <b>{coupon.code}</b>
              <span>{coupon.description || "No description"}</span>
              <span className="admin-status">{coupon.discount_type}</span>
              <span>{coupon.usage_count} used</span>
              <div className="admin-row-actions">
                <button className="admin-quiet" type="button" onClick={() => edit(coupon)}>Edit</button>
                <button className="admin-danger" type="button" disabled={deleting === coupon.id} onClick={() => void remove(coupon)}>
                  {deleting === coupon.id ? "Deleting" : "Delete"}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
