"use client";
import { useState, type FormEvent } from "react";
import { Plus, Pencil, Trash2, UsersRound } from "lucide-react";
import type { AdminCustomer } from "@/lib/admin/commerce";
import type { CommerceList } from "@/lib/admin/commerce-crud";
import type { CustomerFields } from "@/lib/admin/commerce-crud-schema";
import { AddressFields, cleanAddress, commerceRequest, CommercePagination, useCommerceList } from "@/components/admin/commerce-record-tools";

const endpoint="/api/admin/commerce/customers";
function fields(customer?:AdminCustomer):CustomerFields{
  return {first_name:customer?.first_name||"",last_name:customer?.last_name||"",email:customer?.email||"",billing:cleanAddress(customer?.billing,true),shipping:cleanAddress(customer?.shipping)};
}
export function CustomerWorkspace({initial,canManage,canDelete}:{initial:CommerceList<AdminCustomer>;canManage:boolean;canDelete:boolean}){
  const list=useCommerceList("customers",initial);
  const [selected,setSelected]=useState<AdminCustomer|null>(null);
  const [editor,setEditor]=useState<{id:number|null;value:CustomerFields}|null>(null);
  const [busy,setBusy]=useState(false),[feedback,setFeedback]=useState("");
  function start(customer?:AdminCustomer){setSelected(customer||null);setEditor({id:customer?.id??null,value:fields(customer)});setFeedback("");}
  function change(value:Partial<CustomerFields>){setEditor(current=>current?{...current,value:{...current.value,...value}}:current);}
  async function save(event:FormEvent){event.preventDefault();if(!editor||busy)return;setBusy(true);setFeedback("");try{
    const result=await commerceRequest<{customer:AdminCustomer;warning?:string}>(endpoint,editor.id?"PATCH":"POST",{...editor.value,...(editor.id?{id:editor.id}:{})});
    setSelected(result.customer);setEditor(null);list.refresh(true);setFeedback("Customer saved. "+(result.warning||""));
  }catch(e){setFeedback(e instanceof Error?e.message:"Unable to save customer.");}finally{setBusy(false);}}
  async function remove(customer:AdminCustomer){if(busy||!window.confirm("Permanently delete customer #"+customer.id+" ("+customer.email+")? Accounts with order history will be protected. This cannot be undone."))return;setBusy(true);setFeedback("");try{const r=await commerceRequest<{deleted:boolean;warning?:string}>(endpoint,"DELETE",{id:customer.id});if(!r.deleted)throw new Error("Deletion not confirmed.");setSelected(null);setEditor(null);list.refresh(true);setFeedback("Customer deleted. "+(r.warning||""));}catch(e){setFeedback(e instanceof Error?e.message:"Could not delete customer.");}finally{setBusy(false);}}
  return <div className="admin-content space-y-5"><section className="admin-panel"><div className="admin-section-title"><div><p className="admin-kicker">WOOCOMMERCE / CUSTOMER MANAGEMENT</p><h2>Customers</h2></div>{canManage?<button className="admin-primary admin-crud-button" type="button" disabled={busy||Boolean(editor)} onClick={()=>start()}><Plus size={17}/> Add customer</button>:null}</div>
    <div className="admin-workspace-tools"><input className="admin-input" aria-label="Search customers" placeholder="Search customers" value={list.query} onChange={e=>list.setQuery(e.target.value)} maxLength={180}/><button className="admin-quiet" type="button" onClick={()=>list.refresh()} disabled={list.busy}>Refresh</button></div>
    {list.error?<p className="admin-feedback" role="alert">{list.error}</p>:null}{list.busy?<p className="admin-empty" role="status">Loading customers…</p>:null}
    <div className="admin-crud-table">{list.data.items.map(customer=><article key={customer.id}><div className="admin-crud-avatar"><UsersRound size={18}/></div><div><b>{customer.first_name||customer.last_name?[customer.first_name,customer.last_name].filter(Boolean).join(" "):"Customer #"+customer.id}</b><small>#{customer.id} · {customer.email}</small></div><span>{typeof customer.orders_count==="number"?customer.orders_count+" orders":"Order count unavailable"}</span><div className="admin-crud-actions"><button type="button" className="admin-quiet" disabled={busy||Boolean(editor)} onClick={()=>setSelected(customer)}>View</button>{canManage?<button type="button" className="admin-quiet" disabled={busy||Boolean(editor)} onClick={()=>start(customer)} aria-label={"Edit customer "+customer.id}><Pencil size={15}/> Edit</button>:null}{canDelete?<button className="admin-danger" type="button" disabled={busy||Boolean(editor)||Number(customer.orders_count)>0} onClick={()=>void remove(customer)} aria-label={"Delete customer "+customer.id}><Trash2 size={15}/></button>:null}</div></article>)}</div>
    {!list.data.items.length&&!list.busy?<p className="admin-empty">No customers found.</p>:null}
    <CommercePagination page={list.page} total={list.data.total} totalPages={list.data.totalPages} hasNext={list.data.hasNext} busy={list.busy} onPage={list.setPage}/>
  </section>
  {feedback?<p className="admin-feedback" role="status">{feedback}</p>:null}
  {editor?<form className="admin-panel admin-crud-editor" onSubmit={save}><div className="admin-section-title"><div><p className="admin-kicker">CUSTOMER PROFILE</p><h2>{editor.id?"Edit customer #"+editor.id:"New customer"}</h2></div><button className="admin-quiet" type="button" disabled={busy} onClick={()=>{if(window.confirm("Discard unsaved changes?"))setEditor(null);}}>Cancel</button></div>
    <div className="admin-crud-fields"><label>First name<input className="admin-input" value={editor.value.first_name} maxLength={200} disabled={busy} onChange={e=>change({first_name:e.target.value})}/></label><label>Last name<input className="admin-input" value={editor.value.last_name} maxLength={200} disabled={busy} onChange={e=>change({last_name:e.target.value})}/></label><label>Account email<input className="admin-input" type="email" required value={editor.value.email} maxLength={254} disabled={busy} onChange={e=>change({email:e.target.value})}/></label></div>
    <AddressFields title="Billing details" value={editor.value.billing} onChange={billing=>change({billing})} billing disabled={busy}/><AddressFields title="Shipping details" value={editor.value.shipping} onChange={shipping=>change({shipping})} disabled={busy}/>
    <p className="admin-empty">WooCommerce may send account notifications according to its settings. Customer roles and passwords are not editable here.</p><button type="submit" className="admin-primary" disabled={busy}>{busy?"Saving…":"Save customer"}</button>
  </form>:selected?<section className="admin-panel admin-crud-editor"><div className="admin-section-title"><div><p className="admin-kicker">CUSTOMER #{selected.id}</p><h2>{selected.first_name} {selected.last_name}</h2></div><div className="admin-crud-actions">{canManage?<button type="button" className="admin-quiet" onClick={()=>start(selected)} disabled={busy}>Edit</button>:null}<button type="button" className="admin-quiet" onClick={()=>setSelected(null)}>Close</button></div></div><p>{selected.email}</p><AddressFields title="Billing details" value={cleanAddress(selected.billing,true)} onChange={()=>{}} billing disabled/><AddressFields title="Shipping details" value={cleanAddress(selected.shipping)} onChange={()=>{}} disabled/></section>:null}</div>;
}
