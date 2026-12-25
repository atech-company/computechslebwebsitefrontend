"use client";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { Activity, ArrowUpRight, Boxes, Globe, RefreshCw, ReceiptText, TrendingUp, BarChart3, CalendarDays, Package, AlertTriangle } from "lucide-react";
import type { DashboardSnapshot } from "@/lib/admin/dashboard-model";
import { dashboardPercent, summarizeActivity } from "@/lib/admin/dashboard-visuals";
import { DashboardGlobe } from "@/components/admin/dashboard-globe";

const statusColors: Record<string,string> = {Completed:"#2dd4bf",Processing:"#60a5fa",Pending:"#fbbf24","On hold":"#a78bfa",Cancelled:"#fb7185",Refunded:"#f97316",Failed:"#f43f5e",Other:"#94a3b8","In stock":"#2dd4bf",Backorder:"#fbbf24","Out of stock":"#fb7185"};
const colorFor = (label:string) => statusColors[label] || "#94a3b8";
const number = (value:number) => new Intl.NumberFormat("en-US").format(value);

function PanelHeader({kicker,title,icon}:{kicker:string;title:string;icon:ReactNode}) {
  return <div className="dashboard-heading"><div><p className="admin-kicker">{kicker}</p><h2>{title}</h2></div><span className="dashboard-panel-icon">{icon}</span></div>;
}
function Metric({label,value,valueKey,note,icon,color,children}:{label:string;value:ReactNode;valueKey:string;note:string;icon:ReactNode;color:string;children?:ReactNode}){
  return <article className="admin-panel dashboard-kpi dash-enter" style={{"--metric-color":color} as CSSProperties}>
    <div className="dash-metric-top"><span className="dash-metric-icon">{icon}</span><span>{label}</span></div>
    <div className="dash-metric-value" key={valueKey}>{value}</div><small>{note}</small>{children}
  </article>;
}
function MiniProgress({count,total,label,color}:{count:number;total:number;label:string;color:string}){
  const percent=dashboardPercent(count,total);
  return <div className="dash-mini-progress"><div><span>{label}</span><strong>{total?Math.round(percent)+"%":"—"}</strong></div><div className="dash-progress-track" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={total?Math.round(percent):undefined}><i style={{width:percent+"%",background:color}}/></div></div>;
}
function Ring({items,label}:{items:Array<{label:string;count:number}>;label:string}){
  const total=items.reduce((n,x)=>n+x.count,0);let offset=0;
  return <div className="dashboard-ring-layout dash-ring-layout"><svg viewBox="0 0 160 160" role="img" aria-label={label+": "+items.map(x=>x.label+" "+x.count).join(", ")}><circle cx="80" cy="80" r="61" stroke="#26374d" strokeWidth="14" fill="none"/>{items.map(x=>{const length=dashboardPercent(x.count,total),start=offset;offset+=length;return length>0?<circle key={x.label} cx="80" cy="80" r="61" pathLength="100" stroke={colorFor(x.label)} strokeWidth="14" fill="none" strokeDasharray={Math.max(0,length-(length>2&&length<100 ? 0.8 : 0))+" "+(100-Math.max(0,length-(length>2&&length<100 ? 0.8 : 0)))} strokeDashoffset={-start} transform="rotate(-90 80 80)" className="dashboard-ring-segment"/>:null;})}<text x="80" y="80" textAnchor="middle" dominantBaseline="middle" className="dashboard-ring-total">{number(total)}</text><text x="80" y="100" textAnchor="middle" className="dashboard-ring-caption">{label}</text></svg><div className="dash-distribution">{items.map(x=><div key={x.label}><div className="dash-distribution-label"><i style={{background:colorFor(x.label)}}/><span>{x.label}</span><b>{number(x.count)}</b><small>{total?Math.round(dashboardPercent(x.count,total))+"%":"—"}</small></div><div className="dash-progress-track"><i style={{width:dashboardPercent(x.count,total)+"%",background:colorFor(x.label)}}/></div></div>)}</div></div>;
}
function Money({items}:{items:Array<{currency:string;total:number}>}){
  if(!items.length)return <span className="dash-no-value">No qualifying orders</span>;
  return <>{items.map(x=><span key={x.currency}>{new Intl.NumberFormat("en",{style:"currency",currency:x.currency,currencyDisplay:"narrowSymbol"}).format(x.total)} <small>{x.currency}</small></span>)}</>;
}
function ActivityChart({days}:{days:NonNullable<DashboardSnapshot["orders"]>["days"]}){
  const [range,setRange]=useState<3|7>(7);
  const [selected,setSelected]=useState<string|null>(null);
  const model=summarizeActivity(days,range);
  const active=model.days.find(day=>day.date===selected) || model.days.at(-1);
  return <div className="dash-activity-content">
    <div className="dash-chart-toolbar"><div><span className="dashboard-muted">Orders in displayed dates</span><div className="dash-chart-total">{number(model.total)}</div></div><div className="dash-range" aria-label="Activity date range">{([3,7] as const).map(value=><button key={value} type="button" aria-pressed={range===value} onClick={()=>{setRange(value);setSelected(null);}}>{value}D</button>)}</div></div>
    <div className="dash-chart-plot"><div className="dash-chart-axis" aria-hidden="true">{model.ticks.map(tick=><span key={tick}>{tick}</span>)}</div><div className="dash-chart-columns" style={{"--bar-count":model.days.length} as CSSProperties}>{model.days.map((day,index)=><button key={day.date} type="button" className="dash-chart-column" aria-pressed={day.date===active?.date} aria-label={day.date+": "+day.count+" orders"} onClick={()=>setSelected(day.date)}><div className="dash-bar-slot" style={{"--bar-height":dashboardPercent(day.count,model.scale)+"%"} as CSSProperties}><span className="dash-bar-number">{day.count}</span><i className="dash-bar-fill" style={{"--bar-delay":Math.min(index*45,270)+"ms",height:dashboardPercent(day.count,model.scale)+"%"} as CSSProperties}/></div><span className="dash-bar-date">{day.date.slice(5)}</span></button>)}</div></div>
    <div className="dash-chart-footer"><div><CalendarDays size={15}/><span>{active?.date || "No dates"}</span><strong>{active?number(active.count)+" orders":"—"}</strong></div><div><TrendingUp size={15}/><span>Daily average</span><strong>{model.average.toFixed(1)}</strong></div><div><BarChart3 size={15}/><span>Peak day</span><strong>{number(model.peak)}</strong></div></div>
  </div>;
}
function Placeholder({busy,children}:{busy:boolean;children:ReactNode}){
  return <div className="dash-empty" role="status">{busy?<><span className="dash-loading-bar"/><span className="dash-loading-bar"/><span className="dashboard-muted">Loading store statistics…</span></>:<><Activity size={23}/><span className="dashboard-muted">{children}</span></>}</div>;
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
        if(!response.ok){if(!stopped&&(response.status===401||response.status===403))setData(null);throw new Error(response.status===403?"Analytics access denied.":"Dashboard connection unavailable.");}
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
  const completed=o?.statuses.find(x=>x.label==="Completed")?.count??0;
  const processing=o?.statuses.find(x=>x.label==="Processing")?.count??0;
  const inventoryItems=i?[{label:"In stock",count:i.inStock},{label:"Backorder",count:i.backorder},{label:"Out of stock",count:i.outOfStock}]:[];
  if(i && i.sampleCount>inventoryItems.reduce((n,x)=>n+x.count,0)) inventoryItems.push({label:"Other",count:i.sampleCount-inventoryItems.reduce((n,x)=>n+x.count,0)});
  return <div className="admin-content dashboard-live dashboard-redesign" data-testid="admin-live-dashboard">
    <section className="admin-hero dashboard-hero dash-enter">
      <div><p className="admin-kicker">COMPUTECHS / OPERATIONS INTELLIGENCE</p><h2>Store overview</h2><p>Monitor your orders, inventory and worldwide activity.</p><div className="dashboard-connection"><i data-active={Boolean(data&&!failure&&!partial)}/><span>{failure?"Connection interrupted":partial?"Partial data":data?"Live updates · every 30 seconds":"Connecting to store"}</span>{data?<time dateTime={data.updatedAt}>Updated {new Date(data.updatedAt).toLocaleTimeString("en",{timeZone:"Asia/Beirut",hour:"2-digit",minute:"2-digit",second:"2-digit"})} Beirut</time>:null}</div></div>
      <button type="button" className="admin-quiet dashboard-refresh" disabled={busy} onClick={()=>setRefresh(x=>x+1)}><RefreshCw size={16} className={busy?"dashboard-spin":""}/>{busy?"Refreshing":"Refresh"}</button>
    </section>
    {failure?<p className="dashboard-alert" role="alert">{failure} {data?"Showing last available snapshot.":""}</p>:null}
    <section className="dashboard-kpis" aria-label="Key store statistics">
      <Metric label="Recent orders" color="#60a5fa" icon={<ReceiptText size={20}/>} valueKey={String(o?.count??"unavailable")} value={o?number(o.count):"—"} note="Latest 100 WooCommerce orders max">{o?<MiniProgress count={completed} total={o.count} label="Completed" color="#2dd4bf"/>:null}</Metric>
      <Metric label="Order value" color="#2dd4bf" icon={<TrendingUp size={20}/>} valueKey={JSON.stringify(o?.currencyTotals??null)} value={<div className="dashboard-money">{o?<Money items={o.currencyTotals}/>:"—"}</div>} note="Processing / completed · not net revenue">{o?<MiniProgress count={completed+processing} total={o.count} label="Processing + completed" color="#2dd4bf"/>:null}</Metric>
      <Metric label="Catalog items" color="#a78bfa" icon={<Boxes size={20}/>} valueKey={String(i?.total??"unavailable")} value={i?.total!=null?number(i.total):"—"} note="Provider-reported total">{i?<MiniProgress count={i.inStock} total={i.sampleCount} label="In stock (sample)" color="#a78bfa"/>:null}</Metric>
      <Metric label="Low stock" color="#fbbf24" icon={<AlertTriangle size={20}/>} valueKey={String(i?.lowStock??"unavailable")} value={i?number(i.lowStock):"—"} note={"Tracked stock ≤ 3 · "+(i?.sampleCount??15)+"-item sample"}>{i?<MiniProgress count={i.lowStock} total={i.sampleCount} label="Low stock (sample)" color="#fbbf24"/>:null}</Metric>
    </section>
    <section className="dash-main-grid">
      <article className="admin-panel dashboard-panel dash-enter dash-activity-panel"><PanelHeader kicker="PERFORMANCE" title="Order activity" icon={<BarChart3 size={20}/>}/><p className="dashboard-muted">Beirut dates · latest 100 orders; earlier orders may be outside this sample.</p>{o?<ActivityChart days={o.days}/>:<Placeholder busy={busy}>Order activity unavailable.</Placeholder>}</article>
      <article className="admin-panel dashboard-panel dash-enter"><PanelHeader kicker="ORDER FLOW" title="Order status" icon={<ReceiptText size={20}/>}/>{o?<Ring items={o.statuses} label="orders"/>:<Placeholder busy={busy}>Order data unavailable.</Placeholder>}{canViewOrders?<Link className="dashboard-link" href="/admin/orders">Open orders <ArrowUpRight size={14}/></Link>:null}</article>
    </section>
    <section className="dashboard-grid dash-secondary-grid">
      <article className="admin-panel dashboard-panel dash-enter"><PanelHeader kicker="INVENTORY HEALTH" title="Stock distribution" icon={<Package size={20}/>}/><p className="dashboard-muted">First {i?.sampleCount??15} catalog items · not full inventory.</p>{i?<Ring label="sample" items={inventoryItems}/>:<Placeholder busy={busy}>Inventory data unavailable.</Placeholder>}{canViewInventory?<Link className="dashboard-link" href="/admin/inventory">Open inventory <ArrowUpRight size={14}/></Link>:null}</article>
      <article className="admin-panel dashboard-panel dash-enter"><PanelHeader kicker="GLOBAL ORDER GEOGRAPHY" title="Worldwide activity" icon={<Globe size={20}/>}/>{o?<><div className="dash-geo-stat"><b>{number(o.countries.length)}</b><span>Known destination countries · order sample</span></div><DashboardGlobe countries={o.countries} unknownCountry={o.unknownCountry}/></>:<Placeholder busy={busy}>Order destinations unavailable.</Placeholder>}</article>
    </section>
    <section className="admin-panel dashboard-panel dash-enter dash-traffic"><PanelHeader kicker="TRAFFIC ANALYTICS" title="Website visitors" icon={<Activity size={20}/>}/><p className="dashboard-muted">Visitor analytics is not connected. Live visitors and locations are not estimated from orders.</p></section>
  </div>;
}
