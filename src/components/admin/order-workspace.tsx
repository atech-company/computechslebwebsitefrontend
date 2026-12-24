"use client";

import { useMemo, useState } from "react";
import { OrderInvoicePanel } from "@/components/admin/order-invoice";
import { Copy, MessageCircle, ExternalLink } from "lucide-react";
import type { AdminOrder, AdminOrderAddress } from "@/lib/admin/commerce";
import { formatOrderMessage, normalizeWhatsAppPhone, orderWhatsAppUrl, type OrderMessageLanguage } from "@/lib/admin/order-whatsapp";

const statuses = ["pending", "processing", "on-hold", "completed", "cancelled", "refunded", "failed"];

function addressText(address?: AdminOrderAddress) {
  if (!address) return "";
  return [address.address_1, address.address_2, address.city, address.state, address.postcode, address.country].filter(Boolean).join(", ");
}

function OrderMessage({ order }: { order: AdminOrder }) {
  const [language, setLanguage] = useState<OrderMessageLanguage>("en");
  const [phone, setPhone] = useState(order.billing.phone || order.shipping?.phone || "");
  const [feedback, setFeedback] = useState("");
  const country = order.billing.phone ? order.billing.country : order.shipping?.phone ? order.shipping.country : undefined;
  const internationalPhone = normalizeWhatsAppPhone(phone, phone === (order.billing.phone || order.shipping?.phone || "") ? country : undefined);
  const message = formatOrderMessage(order, language);
  const url = internationalPhone ? orderWhatsAppUrl(internationalPhone, message) : null;
  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(message);
      setFeedback("Order message copied.");
    } catch {
      setFeedback("Could not copy automatically. Select the message text and copy it manually.");
    }
  }
  return <div className="admin-order-message">
    <div className="admin-section-title"><div><p className="admin-kicker">CUSTOMER COMMUNICATION</p><h2>Send order via WhatsApp</h2></div><MessageCircle size={22}/></div>
    <div className="admin-order-message-fields">
      <label><span>Customer WhatsApp number</span><input className="admin-input" type="tel" autoComplete="off" value={phone} onChange={event=>{setPhone(event.target.value);setFeedback("");}} placeholder="+961 …"/></label>
      <label><span>Message language</span><select className="admin-input" value={language} onChange={event=>{setLanguage(event.target.value as OrderMessageLanguage);setFeedback("");}}><option value="en">English</option><option value="ar">العربية</option></select></label>
    </div>
    <p className="admin-empty">{internationalPhone ? "Check the recipient: +" + internationalPhone : "Enter a valid international number including + and country code. Lebanese local numbers are accepted when Lebanon is recorded on the order."}</p>
    <label className="admin-order-preview-label">Message preview<textarea className="admin-input admin-order-preview" dir={language==="ar"?"rtl":"ltr"} value={message} readOnly rows={10}/></label>
    <div className="admin-order-message-actions">
      {url ? <a href={url} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" className="admin-primary admin-whatsapp-action"><MessageCircle size={17}/> Open WhatsApp <ExternalLink size={14}/></a> : <button type="button" className="admin-primary" disabled><MessageCircle size={17}/> Open WhatsApp</button>}
      <button type="button" className="admin-quiet" onClick={()=>void copyMessage()}><Copy size={16}/> Copy message</button>
    </div>
    <p className="admin-empty">Review the recipient and message before pressing Send in WhatsApp. Nothing is sent automatically. Delivery addresses and email are not included in the message.</p>
    {feedback ? <p className="admin-feedback" role="status">{feedback}</p> : null}
  </div>;
}

export function OrderWorkspace({ initial, initialQuery = "" }: { initial: AdminOrder[]; initialQuery?: string }) {
  const [orders, setOrders] = useState(initial);
  const [query, setQuery] = useState(initialQuery);
  const [filter, setFilter] = useState("all");
  const [saving, setSaving] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [selected, setSelected] = useState<AdminOrder | null>(null);
  const visible = useMemo(() => orders.filter((order) => (filter === "all" || order.status === filter) && `${order.number} ${order.billing.first_name} ${order.billing.last_name} ${order.billing.email} ${order.billing.phone || ""}`.toLowerCase().includes(query.toLowerCase())), [orders, query, filter]);
  async function changeStatus(order: AdminOrder, status: string) {
    setSaving(order.id); setMessage("");
    try {
      const response = await fetch("/api/admin/commerce/orders", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: order.id, status }) });
      const data = await response.json() as { order?: AdminOrder; message?: string };
      if (!response.ok || !data.order) throw new Error(data.message || "Could not update this order.");
      const updated = data.order;
      setOrders(items => items.map(item => item.id === order.id ? updated : item));
      setSelected(current => current?.id === order.id ? updated : current);
      setMessage(`Order #${order.number} updated to ${status}.`);
    } catch(error) { setMessage(error instanceof Error ? error.message : "Could not update this order."); }
    finally { setSaving(null); }
  }
  const selectOrder = (order: AdminOrder) => setSelected(order);
  return <div className="admin-content space-y-5">
    <section className="admin-panel overflow-hidden">
      <div className="admin-section-title"><div><p className="admin-kicker">LIVE WOOCOMMERCE</p><h2>Orders</h2></div><span>{visible.length} shown</span></div>
      <div className="admin-workspace-tools"><input className="admin-input" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search order, customer, email or phone"/><select className="admin-input" value={filter} onChange={event=>setFilter(event.target.value)}><option value="all">All statuses</option>{statuses.map(status=><option key={status}>{status}</option>)}</select></div>
      {message ? <p className="admin-feedback" role="status">{message}</p> : null}
      <div className="admin-table admin-orders-table">{visible.map(order=><div key={order.id}>
        <button type="button" className="admin-row-link" onClick={()=>selectOrder(order)}><b>#{order.number}</b></button>
        <button type="button" className="admin-row-link" onClick={()=>selectOrder(order)}><span>{order.billing.first_name} {order.billing.last_name}<small>{order.billing.email}</small></span></button>
        <select aria-label={`Status for order ${order.number}`} className="admin-status-select" value={order.status} disabled={saving===order.id} onChange={event=>void changeStatus(order,event.target.value)}>{(!statuses.includes(order.status)?[order.status,...statuses]:statuses).map(status=><option key={status} value={status}>{status}</option>)}</select>
        <span>{order.line_items.reduce((sum,item)=>sum+item.quantity,0)} items</span>
        <div className="admin-order-row-actions"><strong>{order.currency} {order.total}</strong><button type="button" className="admin-quiet" aria-label={`View and send order ${order.number} via WhatsApp`} onClick={()=>selectOrder(order)}><MessageCircle size={15}/> WhatsApp</button></div>
      </div>)}</div>
      {!visible.length ? <p className="admin-empty">No matching orders.</p> : null}
    </section>
    {selected ? <section className="admin-panel admin-detail" aria-label={`Order ${selected.number} details`}>
      <div className="admin-section-title"><div><p className="admin-kicker">ORDER #{selected.number}</p><h2>{selected.billing.first_name} {selected.billing.last_name}</h2></div><button type="button" className="admin-quiet" onClick={()=>setSelected(null)}>Close</button></div>
      <p className="admin-detail-contact">{selected.billing.email}{selected.billing.phone ? ` · ${selected.billing.phone}` : ""}</p>
      <dl className="admin-order-info">
        <div><dt>Order date</dt><dd>{selected.date_created?.replace("T"," ") || "Not provided"}</dd></div>
        <div><dt>Status</dt><dd>{selected.status}</dd></div>
        <div><dt>Payment method</dt><dd>{selected.payment_method_title || "Not provided"}</dd></div>
        <div><dt>Delivery address</dt><dd>{addressText(selected.shipping) || addressText(selected.billing) || "Not provided"}</dd></div>
      </dl>
      <div className="admin-detail-items">{selected.line_items.map((item,index)=><div key={`${item.name}-${index}`}><span>{item.quantity}× {item.name}</span><b>{item.total != null ? `${selected.currency} ${item.total}` : ""}</b></div>)}</div>
      <div className="admin-order-total">{selected.shipping_total != null?<span>Shipping: {selected.currency} {selected.shipping_total}</span>:null}{selected.discount_total != null?<span>Discount: {selected.currency} {selected.discount_total}</span>:null}<strong>Order total: {selected.currency} {selected.total}</strong></div>
      <OrderInvoicePanel key={"invoice-"+selected.id} order={selected}/>
      <OrderMessage key={selected.id} order={selected}/>
    </section> : null}
  </div>;
}
