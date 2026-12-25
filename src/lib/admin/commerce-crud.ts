import "server-only";
import { restFetch, restFetchWithHeaders } from "@/lib/woocommerce/server-rest";
import type { AdminOrder, AdminCustomer } from "@/lib/admin/commerce";
import { mayTrashOrder, type CustomerFields, type OrderCreate, type OrderEdit } from "./commerce-crud-schema";

export class CommerceConflict extends Error {}
export type CommerceList<T> = { items:T[]; page:number; total:number|null; totalPages:number|null; hasNext:boolean };
export type OrderProduct = { id:number; name:string; sku:string; price:string; type:string; status:string; purchasable:boolean; stock_status:string };
function countHeader(headers:Headers,key:string) {
  const raw=headers.get(key);
  if(raw===null||!/^\d+$/.test(raw))return null;
  const n=Number(raw);return Number.isSafeInteger(n)?n:null;
}
async function list<T>(resource:"orders"|"customers",page:number,q:string,status="all"):Promise<CommerceList<T>> {
  const params=new URLSearchParams({page:String(page),per_page:"20",order:"desc",orderby:resource==="orders"?"date":"registered_date"});
  if(q)params.set("search",q);
  if(resource==="customers")params.set("role","customer");
  if(resource==="orders"&&status!=="all")params.set("status",status);
  const {data,headers}=await restFetchWithHeaders<T[]>(resource+"?"+params);
  if(!Array.isArray(data))throw new Error("Invalid catalog response.");
  const total=countHeader(headers,"x-wp-total"),totalPages=countHeader(headers,"x-wp-totalpages");
  return {items:data,page,total,totalPages,hasNext:totalPages!==null?page<totalPages:data.length===20};
}
export const listCustomers=(page:number,q:string)=>list<AdminCustomer>("customers",page,q);
export const listOrders=(page:number,q:string,status:string)=>list<AdminOrder>("orders",page,q,status);
export async function getCustomer(id:number) {
  const customer=await restFetch<AdminCustomer>("/customers/"+id);
  if(customer.id!==id||customer.role!=="customer")throw new CommerceConflict("Only regular WooCommerce customer accounts can be changed.");
  return customer;
}
export const getOrder=(id:number)=>restFetch<AdminOrder>("/orders/"+id);
function write<T>(path:string,method:"POST"|"PUT",body:unknown) {
  return restFetch<T>(path,{method,headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
}
export const createCustomer=(fields:CustomerFields)=>write<AdminCustomer>("/customers","POST",fields);
export async function editCustomer(id:number,fields:CustomerFields) {
  await getCustomer(id);
  return write<AdminCustomer>("/customers/"+id,"PUT",fields);
}
export async function removeCustomer(id:number) {
  const customer=await getCustomer(id);
  const orders=await restFetch<Array<{id:number}>>("/orders?customer="+id+"&per_page=1&_fields=id");
  if(!Array.isArray(orders)||orders.length||Number(customer.orders_count)>0)throw new CommerceConflict("Customer has order history. Retain the account to protect order records.");
  const result=await restFetch<{id?:number}>("/customers/"+id+"?force=true",{method:"DELETE"});
  return result;
}
export async function searchOrderProducts(q:string) {
  const params=new URLSearchParams({type:"simple",status:"publish",per_page:"20",search:q,_fields:"id,name,sku,price,type,status,purchasable,stock_status"});
  const data=await restFetch<OrderProduct[]>("/products?"+params);
  if(!Array.isArray(data))throw new Error("Product search unavailable.");
  return data.filter(p=>p.type==="simple"&&p.status==="publish"&&p.purchasable);
}
async function verifyNewLines(lines:Array<{product_id:number;quantity:number}>) {
  const ids=[...new Set(lines.map(l=>l.product_id))];
  if(!ids.length)return;
  const params=new URLSearchParams({include:ids.join(","),per_page:String(ids.length),type:"simple",status:"publish",_fields:"id,type,status,purchasable"});
  const products=await restFetch<OrderProduct[]>("/products?"+params);
  if(!Array.isArray(products)||ids.some(id=>!products.some(p=>p.id===id&&p.type==="simple"&&p.status==="publish"&&p.purchasable)))throw new CommerceConflict("Some new products are not purchasable simple WooCommerce items.");
}
export async function createOrder(fields:OrderCreate) {
  if(fields.customer_id)await getCustomer(fields.customer_id);
  await verifyNewLines(fields.line_items);
  return write<AdminOrder>("/orders","POST",{...fields,status:"pending",set_paid:false});
}
export async function editOrder({id,...fields}:OrderEdit) {
  const current=await getOrder(id);
  if(current.id!==id)throw new CommerceConflict("Order not found.");
  const financialChange=fields.billing!==undefined||fields.shipping!==undefined||fields.line_items!==undefined;
  if(financialChange&&(current.status!=="pending"||current.date_paid!==null||!Array.isArray(current.refunds)||current.refunds.length))throw new CommerceConflict("Addresses and items can only be edited on unpaid pending orders without refunds. Customer notes can still be edited.");
  if(fields.line_items){
    const oldIds=new Set(current.line_items.map(l=>l.id));
    const seen=new Set<number>();
    let remaining=current.line_items.length;
    const additions:Array<{product_id:number;quantity:number}>=[];
    for(const line of fields.line_items){
      if("id" in line){
        if(!oldIds.has(line.id)||seen.has(line.id))throw new CommerceConflict("An order item is missing or repeated. Refresh and try again.");
        seen.add(line.id);
        if(line.quantity===0){remaining--;continue;}
        if(line.subtotal===undefined||line.total===undefined||Number(line.total)>Number(line.subtotal))throw new CommerceConflict("Supply valid subtotal and discounted total for each changed item.");
      }else{additions.push(line);remaining++;}
    }
    if(remaining<1)throw new CommerceConflict("Keep at least one item in the order.");
    await verifyNewLines(additions);
  }
  return write<AdminOrder>("/orders/"+id,"PUT",fields);
}
export async function trashOrder(id:number) {
  const current=await getOrder(id);
  if(!mayTrashOrder(current)||current.date_paid!==null)throw new CommerceConflict("Only unpaid pending, failed or cancelled orders without refunds can be moved to trash.");
  return restFetch<AdminOrder>("/orders/"+id+"?force=false",{method:"DELETE"});
}
