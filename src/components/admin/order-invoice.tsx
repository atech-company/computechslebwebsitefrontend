"use client";
import { useMemo, useState } from "react";
import { Download, FileText, MessageCircle, Share2 } from "lucide-react";
import type { AdminOrder } from "@/lib/admin/commerce";
import { buildOrderInvoice, formatInvoiceAmount } from "@/lib/admin/order-invoice";
import { normalizeWhatsAppPhone, orderWhatsAppUrl } from "@/lib/admin/order-whatsapp";

export function OrderInvoicePanel({order}:{order:AdminOrder}) {
  const [reference,setReference]=useState("");
  const [open,setOpen]=useState(false);
  const [file,setFile]=useState<{key:string;file:File}|null>(null);
  const [busy,setBusy]=useState(false);
  const [feedback,setFeedback]=useState("");
  const result=useMemo(()=>{
    try{return {invoice:buildOrderInvoice(order,reference),error:""};}
    catch(error){return {invoice:null,error:error instanceof Error?error.message:"Invoice data unavailable."};}
  },[order,reference]);
  const invoice=result.invoice;
  const key=invoice?JSON.stringify(invoice):"";
  const ready=file?.key===key?file.file:null;
  const [canFileShare,setCanFileShare]=useState(false);
  const phone=normalizeWhatsAppPhone(order.billing.phone||order.shipping?.phone||"",order.billing.phone?order.billing.country:order.shipping?.country);
  const chat=phone?orderWhatsAppUrl(phone,"Hello! Please find attached the draft invoice for your ComputechsLeb order #"+order.number+"."):null;
  const money=(n:number|null)=>formatInvoiceAmount(n,invoice?.currency||order.currency);
  async function prepare(){
    if(!invoice)return;
    setBusy(true);setFeedback("");setFile(null);
    try {
      const {createOrderInvoicePdf}=await import("@/lib/admin/order-invoice-pdf");
      const generated=await createOrderInvoicePdf(invoice);
      setFile({key,file:generated});
      try{setCanFileShare(typeof navigator.share==="function" && typeof navigator.canShare==="function" && navigator.canShare({files:[generated]}));}catch{setCanFileShare(false);}
      setFeedback("PDF ready. Review the details before sending.");
    } catch(error){setFeedback(error instanceof Error?error.message:"Could not generate PDF.");}
    finally{setBusy(false);}
  }
  function download(){
    if(!ready)return;
    const url=URL.createObjectURL(ready);
    const a=document.createElement("a");a.href=url;a.download=ready.name;document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
    setFeedback("PDF download requested.");
  }
  async function share(){
    if(!ready||!canFileShare)return;
    try{
      await navigator.share({files:[ready],title:"ComputechsLeb draft invoice"});
      setFeedback("Share action completed. Confirm delivery in your messaging app.");
    }catch(error){if(error instanceof DOMException&&error.name==="AbortError")return;setFeedback("File sharing unavailable. Download the PDF and attach it in WhatsApp.");}
  }
  return <div className="admin-order-invoice">
    <div className="admin-section-title"><div><p className="admin-kicker">DOCUMENTS</p><h2>Invoice PDF</h2></div><button type="button" className="admin-quiet" aria-expanded={open} onClick={()=>setOpen(v=>!v)}><FileText size={16}/> {open?"Hide invoice":"Create invoice"}</button></div>
    {open?<div className="admin-invoice-body">
      <label className="admin-order-preview-label">Invoice reference (optional)<input className="admin-input" value={reference} onChange={e=>{setReference(e.target.value);setFeedback("");}} maxLength={80} placeholder="Pending assignment" disabled={busy}/></label>
      {invoice?<div className="admin-invoice-paper">
        <div className="admin-invoice-head"><div><h3>ComputechsLeb</h3><p>computechsleb.com</p></div><div><strong>DRAFT INVOICE</strong><p>Order date: {invoice.date}</p></div></div>
        <div className="admin-invoice-meta"><b>Bill to: {invoice.customer}</b><p>Invoice number: {invoice.reference||"Pending assignment"}</p><p>Order #{invoice.orderNumber} · {invoice.status} · {invoice.payment}</p></div>
        <div className="admin-invoice-table-wrap"><table className="admin-invoice-table"><thead><tr><th>Product</th><th>Qty</th><th>Original</th><th>Discount</th><th>Total</th></tr></thead><tbody>{invoice.lines.map((line,i)=><tr key={i}><td>{line.name}</td><td>{line.quantity}</td><td>{money(line.original)}</td><td>{money(line.discount)}</td><td>{money(line.total)}</td></tr>)}</tbody></table></div>
        <div className="admin-invoice-summary">{invoice.amounts.map(row=><div key={row.label}><span>{row.label}</span><b>{money(row.value)}</b></div>)}<div className="admin-invoice-grand"><strong>GRAND TOTAL ({invoice.currency})</strong><strong>{money(invoice.total)}</strong></div></div>
        <p className="admin-invoice-note">Draft for review before issuance. This document does not confirm payment or warranty coverage. Original and discount amounts exclude tax.</p>
        {invoice.warnings.map(warning=><p className="admin-invoice-warning" key={warning}>{warning}</p>)}
      </div>:<p className="admin-feedback" role="alert">{result.error}</p>}
      <div className="admin-order-message-actions">
        <button type="button" className="admin-primary" onClick={()=>void prepare()} disabled={busy||!invoice}><FileText size={16}/> {busy?"Generating…":ready?"Regenerate PDF":"Generate PDF"}</button>
        <button type="button" className="admin-quiet" onClick={download} disabled={!ready}><Download size={16}/> Download PDF</button>
        {canFileShare?<button type="button" className="admin-quiet" onClick={()=>void share()} disabled={!ready}><Share2 size={16}/> Share PDF</button>:null}
        {chat&&ready?<a className="admin-primary admin-whatsapp-action" href={chat} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer"><MessageCircle size={16}/> Open WhatsApp</a>:null}
      </div>
      <p className="admin-empty">Check the customer and totals. On supported devices, Share PDF opens the system sharing menu: select WhatsApp and the intended customer. Otherwise download the file, open the customer chat{phone?" (+"+phone+")":""}, and attach the PDF manually before sending. The chat link cannot attach a file automatically.</p>
      {feedback?<p className="admin-feedback" role="status">{feedback}</p>:null}
    </div>:null}
  </div>;
}
