"use client";
import { useState, type FormEvent } from "react";
import { Plus, Search, Trash2 } from "lucide-react";
import type { AdminOrder } from "@/lib/admin/commerce";
import type { OrderProduct } from "@/lib/admin/commerce-crud";
import { AddressFields, cleanAddress, commerceRequest, type EditableAddress } from "@/components/admin/commerce-record-tools";

type ExistingLine={kind:"existing";id:number;name:string;quantity:number;subtotal:string;total:string;removed:boolean};
type AddedLine={kind:"new";key:number;product_id:number;name:string;quantity:number};
type Line=ExistingLine|AddedLine;
const endpoint="/api/admin/commerce/orders";
export function OrderEditor({order,onCancel,onSaved}:{order:AdminOrder|null;onCancel:()=>void;onSaved:(order:AdminOrder,warning?:string)=>void}){
  const editable=!order||(order.status==="pending"&&order.date_paid===null&&Array.isArray(order.refunds)&&!order.refunds.length);
  const itemsEditable=editable&&(!order||order.line_items.every(item=>typeof item.id==="number"));
  const [billing,setBilling]=useState<EditableAddress>(cleanAddress(order?.billing,true));
  const [shipping,setShipping]=useState<EditableAddress>(cleanAddress(order?.shipping));
  const [customer,setCustomer]=useState("");
  const [note,setNote]=useState(order?.customer_note||"");
  const [lines,setLines]=useState<Line[]>(()=>order?.line_items.flatMap(item=>typeof item.id==="number"?[{kind:"existing" as const,id:item.id,name:item.name,quantity:item.quantity,subtotal:item.subtotal??"",total:item.total??"",removed:false}]:[])||[]);
  const [productQuery,setProductQuery]=useState(""),[products,setProducts]=useState<OrderProduct[]>([]),[searching,setSearching]=useState(false),[searched,setSearched]=useState(false),[productError,setProductError]=useState("");
  const [busy,setBusy]=useState(false),[error,setError]=useState("");
  const [nextKey,setNextKey]=useState(1);
  function patchLine(index:number,patch:Partial<Line>){setLines(prev=>prev.map((line,i)=>i===index?{...line,...patch} as Line:line));}
  async function searchProducts(){
    if(searching||!productQuery.trim())return;
    setSearching(true);setProductError("");setSearched(false);setProducts([]);
    try{const response=await fetch(endpoint+"?products=1&q="+encodeURIComponent(productQuery.trim()),{cache:"no-store"});const result=await response.json();if(!response.ok||!Array.isArray(result.products))throw new Error(result.message||"Product search unavailable.");setProducts(result.products);setSearched(true);}
    catch(e){setProductError(e instanceof Error?e.message:"Product search unavailable.");}finally{setSearching(false);}
  }
  function add(product:OrderProduct){
    const existing=lines.findIndex(line=>line.kind==="new"&&line.product_id===product.id);
    if(existing>=0){const line=lines[existing];patchLine(existing,{quantity:Math.min(9999,line.quantity+1)});return;}
    setLines(prev=>[...prev,{kind:"new",key:nextKey,product_id:product.id,name:product.name,quantity:1}]);setNextKey(n=>n+1);
  }
  async function save(event:FormEvent){
    event.preventDefault();if(busy)return;setError("");
    const changes=lines.flatMap<{product_id:number;quantity:number}|{id:number;quantity:number;subtotal?:string;total?:string}>(line=>{
      if(line.kind==="new")return [{product_id:line.product_id,quantity:line.quantity}];
      if(line.removed)return [{id:line.id,quantity:0}];
      const before=order?.line_items.find(item=>item.id===line.id);
      if(before&&before.quantity===line.quantity&&(before.subtotal??"")===line.subtotal&&(before.total??"")===line.total)return [];
      return [{id:line.id,quantity:line.quantity,subtotal:line.subtotal,total:line.total}];
    });
    if(!order&&(!billing.first_name?.trim()||!billing.email?.trim()||!lines.length)){setError("Enter the billing first name, email and at least one product.");return;}
    const body=order?{id:order.id,customer_note:note,...(editable&&JSON.stringify(billing)!==JSON.stringify(cleanAddress(order.billing,true))?{billing}:{}),...(editable&&JSON.stringify(shipping)!==JSON.stringify(cleanAddress(order.shipping))?{shipping}:{}),...(itemsEditable&&changes.length?{line_items:changes}:{})}:{billing,shipping,customer_id:customer.trim()?Number(customer):0,customer_note:note,line_items:changes};
    if(order&&("line_items" in body||"billing" in body||"shipping" in body)&&!window.confirm("Save these changes to the pending order? WooCommerce will recalculate order amounts and taxes. Review the returned total before sending an invoice."))return;
    if(!order&&!window.confirm("Create an unpaid pending order in WooCommerce? Review the returned totals before sending an invoice."))return;
    setBusy(true);
    try{const result=await commerceRequest<{order:AdminOrder;warning?:string}>(endpoint,order?"PATCH":"POST",body);if(!result.order)throw new Error("Save could not be confirmed. Refresh before retrying.");onSaved(result.order,result.warning);}
    catch(e){setError(e instanceof Error?e.message:"Could not save order.");}finally{setBusy(false);}
  }
  return <form className="admin-panel admin-crud-editor" onSubmit={save}><div className="admin-section-title"><div><p className="admin-kicker">WOOCOMMERCE / ORDER EDITOR</p><h2>{order?"Edit order #"+order.number:"Create order"}</h2></div><button type="button" className="admin-quiet" disabled={busy} onClick={()=>{if(window.confirm("Discard unsaved changes?"))onCancel();}}>Cancel</button></div>
    {!order?<label className="admin-crud-label">Customer ID (optional; leave blank for guest)<input type="number" min="1" step="1" className="admin-input" value={customer} disabled={busy} onChange={e=>setCustomer(e.target.value)}/></label>:null}
    {!editable?<p className="admin-empty">Financial and address changes are restricted to unpaid pending orders without refunds. You may update the customer note.</p>:null}
    <AddressFields title="Billing details" value={billing} onChange={setBilling} billing disabled={busy||!editable}/><AddressFields title="Shipping details" value={shipping} onChange={setShipping} disabled={busy||!editable}/>
    <label className="admin-crud-label">Customer note<textarea className="admin-input" rows={3} maxLength={2000} value={note} onChange={e=>setNote(e.target.value)} disabled={busy}/></label>
    {itemsEditable?<fieldset className="admin-crud-fieldset" disabled={busy}><legend>Order items</legend><p className="admin-empty">New simple products use current WooCommerce pricing. For existing lines, enter the full line subtotal and discounted total, excluding tax. WooCommerce calculates final amounts.</p>
      <div className="admin-crud-search"><input aria-label="Search WooCommerce products" className="admin-input" placeholder="Search products by name or SKU" value={productQuery} maxLength={180} onChange={e=>setProductQuery(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();void searchProducts();}}}/><button type="button" className="admin-quiet admin-crud-button" disabled={searching||!productQuery.trim()} onClick={()=>void searchProducts()}><Search size={15}/> {searching?"Searching…":"Search"}</button></div>
      {productError?<p className="admin-feedback" role="alert">{productError}</p>:null}
      {searched&&!products.length?<p className="admin-empty">No purchasable simple products matched.</p>:null}
      {products.length?<div className="admin-crud-product-results">{products.map(p=><div key={p.id}><span>{p.name}<small>{p.sku||"ID "+p.id} · {p.price||"Price unavailable"} · {p.stock_status}</small></span><button className="admin-quiet admin-crud-button" type="button" disabled={lines.length>=100} onClick={()=>add(p)}><Plus size={15}/> Add</button></div>)}</div>:null}
      <div className="admin-crud-lines">{lines.map((line,index)=><div key={line.kind==="new"?"new-"+line.key:"line-"+line.id} className="admin-crud-line"><div><b>{line.name}</b><small>{line.kind==="new"?"New product":line.removed?"Marked for removal":"Existing line"}</small></div>{line.kind==="existing"&&line.removed?<button type="button" className="admin-quiet" onClick={()=>patchLine(index,{removed:false})}>Undo removal</button>:<><label>Qty<input type="number" min="1" max="9999" step="1" required className="admin-input" value={line.quantity||""} onChange={e=>patchLine(index,{quantity:Number(e.target.value)})}/></label>{line.kind==="existing"?<><label>Line subtotal<input className="admin-input" inputMode="decimal" value={line.subtotal} onChange={e=>patchLine(index,{subtotal:e.target.value})}/></label><label>Line total<input className="admin-input" inputMode="decimal" value={line.total} onChange={e=>patchLine(index,{total:e.target.value})}/></label></>:null}<button type="button" className="admin-danger" aria-label={"Remove "+line.name} onClick={()=>line.kind==="new"?setLines(prev=>prev.filter((_,i)=>i!==index)):patchLine(index,{removed:true})}><Trash2 size={15}/></button></>}</div>)}</div>
      {!lines.length?<p className="admin-empty">Search and add at least one product.</p>:null}
    </fieldset>:editable?<p className="admin-empty">Some order item IDs are unavailable; item editing is disabled for this order.</p>:null}
    <p className="admin-empty">Saving does not charge a payment method or issue a refund. WooCommerce may send its configured order notifications. Review shipping, tax and totals in the saved order.</p>
    {error?<p className="admin-feedback" role="alert">{error}</p>:null}<button className="admin-primary" type="submit" disabled={busy||searching}>{busy?"Saving…":order?"Save order":"Create pending order"}</button>
  </form>;
}
