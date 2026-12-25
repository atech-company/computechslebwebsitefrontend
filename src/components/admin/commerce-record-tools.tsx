"use client";
import { useEffect, useState, useRef } from "react";
import type { AdminOrderAddress } from "@/lib/admin/commerce";
import type { CommerceList } from "@/lib/admin/commerce-crud";

export type EditableAddress=AdminOrderAddress & {email?:string};
const addressKeys=["first_name","last_name","company","address_1","address_2","city","state","postcode","country","phone"] as const;
export function cleanAddress(source?:EditableAddress, includeEmail=false):EditableAddress {
  const result:EditableAddress={};
  for(const key of addressKeys)if(typeof source?.[key]==="string")result[key]=source[key];
  if(includeEmail&&typeof source?.email==="string")result.email=source.email;
  return result;
}
export function AddressFields({title,value,onChange,billing=false,disabled=false}:{title:string;value:EditableAddress;onChange:(value:EditableAddress)=>void;billing?:boolean;disabled?:boolean}){
  const fields:Array<{key:keyof EditableAddress;label:string;type?:string}>=[{key:"first_name",label:"First name"},{key:"last_name",label:"Last name"},{key:"company",label:"Company"},{key:"phone",label:"Phone",type:"tel"},{key:"address_1",label:"Address"},{key:"address_2",label:"Address line 2"},{key:"city",label:"City"},{key:"state",label:"State / region"},{key:"postcode",label:"Postal code"},{key:"country",label:"Country code (e.g. LB)"}];
  if(billing)fields.splice(2,0,{key:"email",label:"Billing email",type:"email"});
  return <fieldset className="admin-crud-fieldset" disabled={disabled}><legend>{title}</legend><div className="admin-crud-fields">{fields.map(({key,label,type})=><label key={key}><span>{label}</span><input type={type||"text"} className="admin-input" value={value[key]||""} maxLength={key==="country"?2:key==="email"?254:key==="phone"?40:200} onChange={e=>onChange({...value,[key]:key==="country"?e.target.value.toUpperCase():e.target.value})}/></label>)}</div></fieldset>;
}
export async function commerceRequest<T>(path:string,method:string,body:unknown):Promise<T>{
  const res=await fetch(path,{method,headers:{"Content-Type":"application/json"},body:JSON.stringify(body),cache:"no-store"});
  const data=await res.json().catch(()=>null);
  if(!res.ok||!data)throw new Error(data?.message||"Request could not be confirmed. Refresh before retrying.");
  return data as T;
}
export function useCommerceList<T>(resource:"customers"|"orders",initial:CommerceList<T>,initialQuery="",status="all"){
  const [query,setQuery]=useState(initialQuery),[page,setPage]=useState(initial.page),[revision,setRevision]=useState(0);
  const [data,setData]=useState(initial),[busy,setBusy]=useState(false),[error,setError]=useState("");
  const key=JSON.stringify([page,query.trim(),status,revision]);
  const loaded=useRef(JSON.stringify([initial.page,"","all",0]));
  useEffect(()=>{
    if(loaded.current===key){setBusy(false);setError("");return;}
    const controller=new AbortController();let stopped=false;
    setBusy(true);setError("");
    const timer=setTimeout(async()=>{
      try{
        const p=new URLSearchParams({page:String(page),q:query.trim(),status});
        const res=await fetch("/api/admin/commerce/"+resource+"?"+p,{cache:"no-store",signal:controller.signal});
        const result=await res.json();
        if(!res.ok||!Array.isArray(result.items))throw new Error(result.message||"Unable to load records.");
        if(!stopped){loaded.current=key;setData(result);}
      }catch(e){if(!stopped&&!controller.signal.aborted)setError(e instanceof Error?e.message:"Unable to load records.");}
      finally{if(!stopped)setBusy(false);}
    },query.trim()?250:0);
    return()=>{stopped=true;controller.abort();clearTimeout(timer);};
  },[key,page,query,status,resource]);
  return {data,busy,error,query,page,setPage,setQuery:(value:string)=>{setPage(1);setQuery(value);},refresh:(first=false)=>{if(first)setPage(1);setRevision(v=>v+1);}};
}
export function CommercePagination({page,total,totalPages,hasNext,busy,onPage}:{page:number;total:number|null;totalPages:number|null;hasNext:boolean;busy:boolean;onPage:(page:number)=>void}){
  return <div className="admin-crud-pagination"><span>{total!==null?total+" records · ":""}Page {page}{totalPages!==null?" of "+Math.max(totalPages,1):""}</span><div><button className="admin-quiet" type="button" disabled={busy||page<=1} onClick={()=>onPage(page-1)}>Previous</button><button className="admin-quiet" type="button" disabled={busy||!hasNext} onClick={()=>onPage(page+1)}>Next</button></div></div>;
}
