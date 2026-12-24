import type { AdminOrder } from "@/lib/admin/commerce";

export type InvoiceLine = { name: string; quantity: number; original: number | null; discount: number | null; total: number | null };
export type InvoiceAmount = { label: string; value: number | null };
export type OrderInvoice = {
  reference: string; orderNumber: string; date: string; customer: string;
  currency: string; status: string; payment: string;
  lines: InvoiceLine[]; amounts: InvoiceAmount[]; total: number;
  warnings: string[];
};
function amount(value: string | undefined): number | null {
  if (typeof value !== "string" || !/^-?\d+(?:\.\d+)?$/.test(value.trim())) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && Math.abs(parsed) <= 1e12 ? parsed : null;
}
function sumKnown(values: Array<number | null>): number | null {
  return values.every((n): n is number => n !== null) ? values.reduce((sum,n)=>sum+n,0) : null;
}
export function formatInvoiceAmount(value: number | null, currency: string): string {
  if (value === null) return "—";
  return new Intl.NumberFormat("en-US", { style:"currency", currency, currencyDisplay:"symbol" }).format(Math.abs(value)<1e-9?0:value);
}
export function buildOrderInvoice(order: AdminOrder, reference = ""): OrderInvoice {
  if (!/^[A-Z]{3}$/.test(order.currency)) throw new Error("Order currency is missing or invalid.");
  const total = amount(order.total);
  if (total === null) throw new Error("Order total is missing or invalid.");
  const lines = order.line_items.map(item => {
    const original=amount(item.subtotal), lineTotal=amount(item.total);
    return {name:item.name,quantity:item.quantity,original,discount:original!==null&&lineTotal!==null?original-lineTotal:null,total:lineTotal};
  });
  const original = sumKnown(lines.map(x=>x.original));
  const lineTotal = sumKnown(lines.map(x=>x.total));
  const discount = amount(order.discount_total);
  const shipping = amount(order.shipping_total);
  const tax = amount(order.total_tax);
  const fees = Array.isArray(order.fee_lines) ? sumKnown(order.fee_lines.map(f=>amount(f.total))) : null;
  const refunds = Array.isArray(order.refunds) ? sumKnown(order.refunds.map(r=>amount(r.total))) : null;
  const warnings: string[] = [];
  if (lines.some(l=>l.original===null||l.total===null)||original===null||discount===null||shipping===null||tax===null||fees===null) warnings.push("Some breakdown amounts are unavailable; a dash means unknown, not zero.");
  const digits = new Intl.NumberFormat("en-US",{style:"currency",currency:order.currency}).resolvedOptions().maximumFractionDigits ?? 2;
  const tolerance = Math.pow(10,-digits)/2+1e-8;
  if(original!==null&&lineTotal!==null&&discount!==null&&Math.abs(original-discount-lineTotal)>tolerance) warnings.push("Reported discount differs from line discounts; review before issue.");
  if(lineTotal!==null&&shipping!==null&&tax!==null&&fees!==null&&Math.abs(lineTotal+shipping+tax+fees-total)>tolerance) warnings.push("Line totals, shipping, fees and tax do not reconcile with the recorded order total.");
  if((refunds!==null&&refunds!==0)||order.status==="refunded") warnings.push("This order has refunds; the original order total is not the current balance.");
  if(["cancelled","failed","refunded"].includes(order.status)) warnings.push("Order status: "+order.status+". Review before sending.");
  const amounts: InvoiceAmount[] = [{label:"Subtotal (before discounts, excl. tax)",value:original},{label:"Total discount",value:discount===null?null:-discount},{label:"Shipping (excl. tax)",value:shipping},{label:"Fees (excl. tax)",value:fees},{label:"Total tax",value:tax}];
  if(refunds!==null&&refunds!==0) amounts.push({label:"Recorded refunds (not deducted below)",value:-Math.abs(refunds)});
  const date = order.date_created?.slice(0,10);
  return {
    reference:reference.trim().slice(0,80),orderNumber:order.number,
    date:date&&/^\d{4}-\d{2}-\d{2}$/.test(date)?date:"Not provided",
    customer:[order.billing.first_name,order.billing.last_name].filter(Boolean).join(" ").trim()||"Not provided",
    currency:order.currency,status:order.status,payment:order.payment_method_title||"Not provided",
    lines,amounts,total,warnings,
  };
}
