"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, ArrowUpRight, Boxes, Globe, RefreshCw, ReceiptText, TrendingUp } from "lucide-react";
import type { DashboardSnapshot } from "@/lib/admin/dashboard-model";
import { DashboardGlobe } from "@/components/admin/dashboard-globe";

const colors=["#5eead4","#60a5fa","#fbbf24","#a78bfa","#fb7185","#94a3b8","#f97316","#64748b"];
function Ring({items,label}:{items:Array<{label:string;count:number}>;label:string}){
  const total=items.reduce((n,x)=>n+x.count,0);let offset=0;
  return <div className="dashboard-ring-layout"><svg viewBox="0 0 140 140" role="img" aria-label={label+": "+items.map(x=>x.label+" "+x.count).join(", ")}><circle cx="70" cy="70" r="53" stroke="#26374d" strokeWidth="16" fill="none"/>{items.map((x,i)=>{const length=total?x.count/total*100:0,start=offset;offset+=length;return length>0?<circle key={x.label} cx="70" cy="70" r="53" pathLength="100" stroke={colors[i%colors.length]} strokeWidth="16" fill="none" strokeDasharray={length+" "+(100-length)} strokeDashoffset={-start} transform="rotate(-90 70 70)" className="dashboard-ring-segment"/>:null;})}<text x="70" y="70" textAnchor="middle" className="dashboard-ring-total">{total}</text><text x="70" y="85" textAnchor="middle" className="dashboard-ring-caption">{label}</text></svg><div className="dashboard-legend">{items.map((x,i)=><div key={x.label}><i style={{background:colors[i%colors.length]}}/><span>{x.label}</span><strong>{x.count}</strong></div>)}</div></div>;
}
function Money({items}:{items:Array<{currency:string;total:number}>}){
  if(!items.length)return <span>No qualifying orders</span>;
  return <>{items.map(x=><span key={x.currency}>{new Intl.NumberFormat("en",{style:"currency",currency:x.currency,currencyDisplay:"narrowSymbol"}).format(x.total)} <small>{x.currency}</small></span>)}</>;
}
export function LiveDashboard({canViewOrders,canViewInventory}:{canViewOrders:boolean;canViewInventory:boolean}){
  const [data,setData]=useState<DashboardSnapshot|null>(null);
  const [failure,setFailure]=useState("");
  const [refresh,setRefresh]=useState(0);
  const [busy,setBusy]=useState(true);
  useEffect(()=>{
    let stopped=false,running=false,timeout:ReturnType<typeof setTimeout>|undefined,controller:AbortController|undefined;
    async function load(){
      timeout=undefined;
      if(stopped||document.hidden||running)return;
      running=true;
      controller=new AbortController();setBusy(true);
      try{
        const response=await fetch("/api/admin/dashboard",{cache:"no-store",signal:controller.signal});
        if(!response.ok)throw new Error(response.status===403?"Analytics access denied.":"Dashboard connection unavailable.");
        const result=await response.json() as DashboardSnapshot;
        if(!stopped){setData(result);setFailure("");}
      }catch(error){if(!stopped&&!controller.signal.aborted)setFailure(error instanceof Error?error.message:"Dashboard unavailable.");}
      finally{running=false;if(!stopped){setBusy(false);if(!document.hidden)timeout=setTimeout(load,30000);}}
    }
    function visibility(){if(timeout)clearTimeout(timeout);timeout=undefined;if(!document.hidden&&!running)void load();}
    void load();document.addEventListener("visibilitychange",visibility);
    return()=>{stopped=true;controller?.abort();if(timeout)clearTimeout(timeout);document.removeEventListener("visibilitychange",visibility);};
  },[refresh]);
  const o=data?.orders,i=data?.inventory;
  const partial=data&&(!o||!i);
  const max=Math.max(1,...(o?.days.map(d=>d.count)||[]));
  return <div className="admin-content dashboard-live">
    <section className="admin-hero dashboard-hero">
      <div><p className="admin-kicker">COMPUTECHS · OPERATIONS INTELLIGENCE</p><h2>Store activity</h2><p>Orders, stock and geographic activity in one place.</p><div className="dashboard-connection"><i data-active={Boolean(data&&!failure&&!partial)}/><span>{failure?"Connection interrupted":partial?"Partial data":data?"Auto-refresh every 30 seconds":"Connecting to store"}</span>{data?<time dateTime={data.updatedAt}>Updated {new Date(data.updatedAt).toLocaleTimeString("en",{timeZone:"Asia/Beirut",hour:"2-digit",minute:"2-digit",second:"2-digit"})} Beirut</time>:null}</div></div>
      <button type="button" className="admin-quiet dashboard-refresh" disabled={busy} onClick={()=>setRefresh(x=>x+1)}><RefreshCw size={16} className={busy?"dashboard-spin":""}/>{busy?"Refreshing":"Refresh"}</button>
    </section>
    {failure?<p className="dashboard-alert" role="alert">{failure} {data?"Showing last available snapshot.":""}</p>:null}
    <section className="dashboard-kpis">
      <article className="admin-panel dashboard-kpi"><ReceiptText size={21}/><span>Recent orders</span><b>{o?.count??"—"}</b><small>Latest 100 orders maximum</small></article>
      <article className="admin-panel dashboard-kpi"><TrendingUp size={21}/><span>Processing / completed value</span><b className="dashboard-money">{o?<Money items={o.currencyTotals}/>:"—"}</b><small>Recent order sample · not net revenue</small></article>
      <article className="admin-panel dashboard-kpi"><Boxes size={21}/><span>Catalog items</span><b>{i?.total??"—"}</b><small>{i?.total===null?"Total unavailable from provider":"Provider-reported total"}</small></article>
      <article className="admin-panel dashboard-kpi"><Activity size={21}/><span>Low stock</span><b>{i?.lowStock??"—"}</b><small>First {i?.sampleCount??15} catalog items · tracked stock ≤ 3</small></article>
    </section>
    <section className="dashboard-grid">
      <article className="admin-panel dashboard-panel"><div className="dashboard-heading"><div><p className="admin-kicker">ACTIVITY</p><h2>Orders over 7 days</h2></div><Activity size={20}/></div><p className="dashboard-muted">Beirut dates · latest 100 orders only; earlier orders may be outside this sample.</p>{o?<div className="dashboard-bars" role="img" aria-label={o.days.map(d=>d.date+": "+d.count).join(", ")}>{o.days.map(d=><div key={d.date} className="dashboard-bar"><strong>{d.count}</strong><div className="dashboard-bar-track"><i style={{height:(d.count/max*100)+"%"}}/></div><span>{d.date.slice(5)}</span></div>)}</div>:<p className="dashboard-muted">{busy?"Loading activity…":"Order data unavailable"}</p>}</article>
      <article className="admin-panel dashboard-panel"><div className="dashboard-heading"><div><p className="admin-kicker">ORDER FLOW</p><h2>Status distribution</h2></div><ReceiptText size={20}/></div>{o?<Ring items={o.statuses} label="orders"/>:<p className="dashboard-muted">Order data unavailable</p>}{canViewOrders?<Link className="dashboard-link" href="/admin/orders">Open orders <ArrowUpRight size={14}/></Link>:null}</article>
      <article className="admin-panel dashboard-panel"><div className="dashboard-heading"><div><p className="admin-kicker">INVENTORY</p><h2>Stock distribution</h2></div><Boxes size={20}/></div><p className="dashboard-muted">First {i?.sampleCount??15} catalog items, not the full catalog.</p>{i?<Ring label="sample" items={[{label:"In stock",count:i.inStock},{label:"Backorder",count:i.backorder},{label:"Out of stock",count:i.outOfStock}]}/>:<p className="dashboard-muted">Inventory data unavailable</p>}{canViewInventory?<Link className="dashboard-link" href="/admin/inventory">Open inventory <ArrowUpRight size={14}/></Link>:null}</article>
      <article className="admin-panel dashboard-panel"><div className="dashboard-heading"><div><p className="admin-kicker">LIVE ORDER GEOGRAPHY</p><h2>Global activity</h2></div><Globe size={20}/></div>{o?<DashboardGlobe countries={o.countries} unknownCountry={o.unknownCountry}/>:<p className="dashboard-muted">Order destinations unavailable.</p>}</article>
    </section>
    <section className="admin-panel dashboard-panel"><div className="dashboard-heading"><div><p className="admin-kicker">TRAFFIC ANALYTICS</p><h2>Website visitors</h2></div><Activity size={20}/></div><p className="dashboard-muted">No visitor analytics feed is configured in this dashboard. Live visitors and visitor locations are not estimated from orders.</p></section>
  </div>;
}
