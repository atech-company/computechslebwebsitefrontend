"use client";

import { useState } from "react";
import { OrderEditor } from "@/components/admin/order-editor";
import { CommercePagination, useCommerceList, commerceRequest } from "@/components/admin/commerce-record-tools";
import type { CommerceList } from "@/lib/admin/commerce-crud";
import { mayTrashOrder } from "@/lib/admin/commerce-crud-schema";
import { OrderInvoicePanel } from "@/components/admin/order-invoice";
import { Copy, MessageCircle, ExternalLink, Plus, Pencil, Trash2 } from "lucide-react";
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

export function OrderWorkspace({ initial, initialPage, initialQuery = "", canManage = false, canDelete = false }: { initial: AdminOrder[]; initialPage?:CommerceList<AdminOrder>; initialQuery?: string; canManage?:boolean; canDelete?:boolean }) {
  const [filter, setFilter] = useState("all");
  const list=useCommerceList("orders",initialPage||{items:initial,page:1,total:null,totalPages:null,hasNext:initial.length===20},initialQuery,filter);
  const [saving, setSaving] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [selected, setSelected] = useState<AdminOrder | null>(null);
  const [editor,setEditor]=useState<{order:AdminOrder|null}|null>(null);
  const visible=list.data.items;
  async function changeStatus(order: AdminOrder, status: string) {
    if(saving!==null||editor||!window.confirm("Change order #"+order.number+" to "+status+"? WooCommerce may adjust stock or send notifications. Changing status does not issue a payment refund."))return;
    setSaving(order.id); setMessage("");
    try {
      const data=await commerceRequest<{order:AdminOrder;warning?:string}>("/api/admin/commerce/orders","PATCH",{id:order.id,status});
      if(!data.order)throw new Error("Could not confirm status update.");
      setSelected(current=>current?.id===order.id?data.order:current);
      list.refresh();
      setMessage("Order #"+order.number+" updated to "+data.order.status+". "+(data.warning||""));
    } catch(error) { setMessage(error instanceof Error ? error.message : "Could not update this order."); }
    finally { setSaving(null); }
  }
  async function remove(order:AdminOrder){
    if(saving!==null||editor||!window.confirm("Move unpaid order #"+order.number+" to WooCommerce trash? No refund or permanent deletion will be performed."))return;
    setSaving(order.id);setMessage("");
    try{const result=await commerceRequest<{deleted:boolean;warning?:string}>("/api/admin/commerce/orders","DELETE",{id:order.id});if(!result.deleted)throw new Error("Deletion not confirmed.");setSelected(current=>current?.id===order.id?null:current);list.refresh(true);setMessage("Order moved to trash. "+(result.warning||""));}
    catch(error){setMessage(error instanceof Error?error.message:"Could not move order to trash.");}finally{setSaving(null);}
  }
  const selectOrder = (order: AdminOrder) => {if(!editor)setSelected(order);};
  function saved(order:AdminOrder,warning?:string){setSelected(order);setEditor(null);list.refresh(true);setMessage("Order #"+order.number+" saved. Review the current totals. "+(warning||""));}
  return <div className="admin-content space-y-5">
    <section className="admin-panel overflow-hidden">
      <div className="admin-section-title"><div><p className="admin-kicker">LIVE WOOCOMMERCE</p><h2>Orders</h2></div><div className="admin-crud-actions"><span>{visible.length} shown</span>{canManage?<button type="button" className="admin-primary admin-crud-button" disabled={saving!==null||Boolean(editor)} onClick={()=>{setSelected(null);setEditor({order:null});setMessage("");}}><Plus size={17}/> Add order</button>:null}</div></div>
      <div className="admin-workspace-tools"><input className="admin-input" aria-label="Search orders" value={list.query} onChange={event=>list.setQuery(event.target.value)} maxLength={180} placeholder="Search WooCommerce orders"/><select className="admin-input" value={filter} onChange={event=>{list.setPage(1);setFilter(event.target.value);}}><option value="all">All statuses</option>{statuses.map(status=><option key={status}>{status}</option>)}</select><button type="button" className="admin-quiet" disabled={list.busy} onClick={()=>list.refresh()}>Refresh</button></div>
      {list.error?<p className="admin-feedback" role="alert">{list.error}</p>:null}{list.busy?<p className="admin-empty" role="status">Loading orders…</p>:null}
      {message ? <p className="admin-feedback" role="status">{message}</p> : null}
      <div className="admin-table admin-orders-table">{visible.map(order=><div key={order.id}>
        <button type="button" className="admin-row-link" onClick={()=>selectOrder(order)}><b>#{order.number}</b></button>
        <button type="button" className="admin-row-link" onClick={()=>selectOrder(order)}><span>{order.billing.first_name} {order.billing.last_name}<small>{order.billing.email}</small></span></button>
        <select aria-label={`Status for order ${order.number}`} className="admin-status-select" value={order.status} disabled={saving!==null||Boolean(editor)||list.busy} onChange={event=>void changeStatus(order,event.target.value)}>{(!statuses.includes(order.status)?[order.status,...statuses]:statuses).map(status=><option key={status} value={status}>{status}</option>)}</select>
        <span>{order.line_items.reduce((sum,item)=>sum+item.quantity,0)} items</span>
        <div className="admin-order-row-actions"><strong>{order.currency} {order.total}</strong><button type="button" className="admin-quiet" aria-label={`View and send order ${order.number} via WhatsApp`} disabled={Boolean(editor)||saving!==null} onClick={()=>selectOrder(order)}><MessageCircle size={15}/> WhatsApp</button>{canManage?<button type="button" className="admin-quiet admin-crud-button" disabled={saving!==null||Boolean(editor)||list.busy} onClick={()=>{setSelected(order);setEditor({order});setMessage("");}} aria-label={"Edit order "+order.number}><Pencil size={15}/> Edit</button>:null}{canDelete&&mayTrashOrder(order)&&order.date_paid===null?<button type="button" className="admin-danger" disabled={saving!==null||Boolean(editor)||list.busy} aria-label={"Trash order "+order.number} onClick={()=>void remove(order)}><Trash2 size={15}/></button>:null}</div>
      </div>)}</div>
      {!visible.length&&!list.busy ? <p className="admin-empty">No matching orders.</p> : null}
      <CommercePagination page={list.page} total={list.data.total} totalPages={list.data.totalPages} hasNext={list.data.hasNext} busy={list.busy} onPage={list.setPage}/>
    </section>
    {editor?<OrderEditor key={editor.order?.id??"new"} order={editor.order} onCancel={()=>setEditor(null)} onSaved={saved}/>:selected ? <section className="admin-panel admin-detail" aria-label={`Order ${selected.number} details`}>
      <div className="admin-section-title"><div><p className="admin-kicker">ORDER #{selected.number}</p><h2>{selected.billing.first_name} {selected.billing.last_name}</h2></div><div className="admin-crud-actions">{canManage?<button type="button" className="admin-quiet admin-crud-button" disabled={saving!==null} onClick={()=>setEditor({order:selected})}><Pencil size={15}/> Edit order</button>:null}<button type="button" className="admin-quiet" onClick={()=>setSelected(null)}>Close</button></div></div>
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
