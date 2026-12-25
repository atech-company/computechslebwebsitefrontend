import { z } from "zod";
export const recordId = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
const short = z.string().trim().max(200);
const address = z.object({
  first_name:short.optional(),last_name:short.optional(),company:short.optional(),address_1:short.optional(),address_2:short.optional(),
  city:short.optional(),state:short.optional(),postcode:z.string().trim().max(30).optional(),
  country:z.union([z.literal(""),z.string().regex(/^[A-Z]{2}$/)]).optional(),phone:z.string().trim().max(40).optional(),
}).strict();
const billing = address.extend({email:z.union([z.literal(""),z.string().trim().email().max(254)]).optional()}).strict();
export const customerFields=z.object({
  first_name:short,last_name:short,email:z.string().trim().email().max(254),billing,shipping:address
}).strict();
export const customerUpdate=customerFields.extend({id:recordId}).strict();
export const orderStatuses=["pending","processing","on-hold","completed","cancelled","refunded","failed"] as const;
const quantity=z.number().int().min(1).max(9999);
const money=z.string().regex(/^\d{1,10}(?:\.\d{1,6})?$/);
const newLine=z.object({product_id:recordId,quantity}).strict();
const editLine=z.object({id:recordId,quantity:z.number().int().min(0).max(9999),subtotal:money.optional(),total:money.optional()}).strict();
export const orderCreate=z.object({
  billing:billing.extend({first_name:short.min(1),email:z.string().trim().email().max(254)}).strict(),
  shipping:address,customer_id:z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),customer_note:z.string().max(2000),
  line_items:z.array(newLine).min(1).max(100)
}).strict();
export const orderEdit=z.object({
  id:recordId,billing:billing.optional(),shipping:address.optional(),customer_note:z.string().max(2000).optional(),
  line_items:z.array(z.union([newLine,editLine])).min(1).max(100).optional()
}).strict().refine(v=>v.billing!==undefined||v.shipping!==undefined||v.customer_note!==undefined||v.line_items!==undefined,"No changes supplied");
export const statusEdit=z.object({id:recordId,status:z.enum(orderStatuses)}).strict();
export const deleteRecord=z.object({id:recordId}).strict();
export function canManageCommerce(role:string){return role==="owner"||role==="manager";}
export function mayTrashOrder(order:{status:string;date_paid?:string|null;refunds?:unknown[]}){
  return ["pending","failed","cancelled"].includes(order.status)&&order.date_paid===null&&Array.isArray(order.refunds)&&order.refunds.length===0;
}
export function parseListQuery(url:string){
  const p=new URL(url).searchParams;
  const page=Number(p.get("page")||1),q=(p.get("q")||"").trim(),status=p.get("status")||"all";
  if(!Number.isSafeInteger(page)||page<1||page>100000||q.length>180||status!=="all"&&!orderStatuses.includes(status as typeof orderStatuses[number]))throw new Error("Invalid list filters.");
  return {page,q,status};
}
export type CustomerFields=z.infer<typeof customerFields>;
export type OrderCreate=z.infer<typeof orderCreate>;
export type OrderEdit=z.infer<typeof orderEdit>;
