"use client";
import { useEffect, useState } from "react";

const locations: Record<string, [number,number]> = {
  LB:[33.9,35.8],SY:[35,38],JO:[31,36],IQ:[33,44],SA:[24,45],AE:[24,54],QA:[25.3,51.2],KW:[29.4,47.5],OM:[21,56],BH:[26,50.5],EG:[27,30],TR:[39,35],CY:[35,33],PS:[31.9,35.2],IL:[31.5,35],IR:[32,53],YE:[15,48],MA:[32,-6],DZ:[28,3],TN:[34,9],LY:[27,18],SD:[16,30],ET:[9,40],NG:[9,8],KE:[0,38],ZA:[-30,25],GH:[8,-1],SN:[14,-14],CD:[-3,23],
  US:[38,-97],CA:[56,-106],MX:[23,-102],BR:[-10,-52],AR:[-35,-64],CL:[-32,-71],CO:[4,-73],PE:[-9,-75],VE:[7,-66],EC:[-1,-79],UY:[-33,-56],
  GB:[54,-3],FR:[46,2],DE:[51,10],IT:[42,12],ES:[40,-4],PT:[39,-8],NL:[52,5],BE:[50.8,4.5],CH:[47,8],AT:[47,14],SE:[62,16],NO:[62,10],FI:[64,26],DK:[56,10],IE:[53,-8],PL:[52,19],GR:[39,22],RO:[46,25],UA:[49,32],CZ:[50,15],HU:[47,19],BG:[43,25],HR:[45,16],RS:[44,21],RU:[61,100],
  IN:[22,79],PK:[30,69],BD:[24,90],CN:[35,105],JP:[36,138],KR:[36,128],TW:[24,121],HK:[22.3,114.2],SG:[1.35,103.8],MY:[4,102],TH:[15,101],ID:[-3,118],PH:[12,122],VN:[16,108],AU:[-25,134],NZ:[-41,174],LK:[7,81],NP:[28,84],KZ:[48,67],AF:[34,66],UZ:[41,64],GE:[42,43],AM:[40,45],AZ:[40,48],
};
// Simplified continent silhouettes, purely illustrative (not political borders).
const continents: Array<Array<[number,number]>> = [
  [[70,-168],[72,-140],[68,-100],[75,-80],[60,-65],[48,-53],[44,-68],[30,-82],[25,-80],[25,-98],[18,-105],[32,-117],[48,-125],[60,-145],[70,-168]],
  [[12,-80],[5,-78],[-4,-81],[-18,-72],[-38,-73],[-55,-67],[-50,-45],[-30,-48],[-10,-35],[2,-50],[12,-65],[12,-80]],
  [[59,-44],[72,-57],[83,-35],[81,-20],[65,-18],[59,-44]],
  [[36,-10],[44,-10],[48,-5],[55,-8],[62,5],[71,25],[65,40],[72,60],[75,100],[70,140],[62,170],[49,145],[40,130],[28,120],[20,105],[8,100],[22,80],[7,78],[24,65],[30,50],[37,35],[43,28],[37,15],[36,-10]],
  [[37,-10],[30,-16],[15,-17],[4,9],[-18,12],[-35,18],[-34,29],[-15,40],[11,51],[25,35],[32,32],[37,10],[37,-10]],
  [[-12,113],[-22,114],[-34,115],[-39,145],[-27,153],[-12,142],[-12,113]],
];
const rad=Math.PI/180;
const r=116;
function project(lat:number,lon:number,center:number) {
  const p=lat*rad, l=(lon-center)*rad, tilt=15*rad;
  const z=Math.cos(p)*Math.cos(l);
  const y=Math.sin(p)*Math.cos(tilt)-z*Math.sin(tilt);
  return {x:150+r*Math.cos(p)*Math.sin(l), y:140-r*y, visible:Math.sin(p)*Math.sin(tilt)+z*Math.cos(tilt)>0};
}
function line(points:Array<[number,number]>,center:number) {
  let pen=false, d="";
  for(const [lat,lon] of points){const p=project(lat,lon,center);if(!p.visible){pen=false;continue;}d+=(pen?"L":"M")+p.x.toFixed(1)+","+p.y.toFixed(1)+" ";pen=true;}
  return d;
}
const names=new Intl.DisplayNames(["en"],{type:"region"});
function countryName(code:string){try{return names.of(code)||code;}catch{return code;}}
export function DashboardGlobe({countries,unknownCountry}:{countries:Array<{code:string;count:number}>;unknownCountry:number}) {
  const [angle,setAngle]=useState(35);
  const [rotate,setRotate]=useState(false);
  const [selected,setSelected]=useState<string|null>(null);
  useEffect(()=>{if(!rotate)return;const timer=window.setInterval(()=>setAngle(a=>(a+2)%360),100);return()=>window.clearInterval(timer);},[rotate]);
  const mapped=countries.filter(x=>locations[x.code]);
  const unmapped=countries.filter(x=>!locations[x.code]).reduce((n,x)=>n+x.count,0);
  return <div className="dashboard-globe-layout">
    <div className="dashboard-earth">
      <svg viewBox="0 0 300 280" role="img" aria-label="Rotatable globe showing approximate countries of recent orders">
        <defs><radialGradient id="dashboard-ocean" cx="32%" cy="28%" r="78%"><stop stopColor="#244d65"/><stop offset="1" stopColor="#091728"/></radialGradient></defs>
        <circle cx="150" cy="140" r="124" fill="none" stroke="#61cee8" strokeOpacity=".15"/>
        <circle cx="150" cy="140" r={r} fill="url(#dashboard-ocean)" stroke="#73d5f5" strokeOpacity=".55"/>
        {Array.from({length:11},(_,i)=>-75+i*15).map(lat=><path key={lat} d={line(Array.from({length:121},(_,i)=>[lat,-180+i*3] as [number,number]),angle)} stroke="#74b8d3" strokeOpacity=".25" fill="none"/>)}
        {Array.from({length:12},(_,i)=>-180+i*30).map(lon=><path key={lon} d={line(Array.from({length:61},(_,i)=>[-90+i*3,lon] as [number,number]),angle)} stroke="#74b8d3" strokeOpacity=".25" fill="none"/>)}
        {continents.map((points,index)=><path key={index} d={line(points,angle)} stroke="#7ad3c1" strokeOpacity=".58" strokeWidth="1.25" strokeLinejoin="round" fill="none"/>)}
        {mapped.map(c=>{const [lat,lon]=locations[c.code],p=project(lat,lon,angle);return p.visible?<g key={c.code}><title>{countryName(c.code)}: {c.count} orders</title><circle className="dashboard-globe-pulse" cx={p.x} cy={p.y} r={Math.min(12,5+Math.sqrt(c.count))} fill="#5eead4" opacity=".24"/><circle cx={p.x} cy={p.y} r={selected===c.code?5:3.5} fill="#99f6e4" stroke="#102b37" strokeWidth="1"/>{selected===c.code?<text x={p.x} y={p.y-12} textAnchor="middle" fontSize="10" fill="#effcff">{c.code}</text>:null}</g>:null;})}
      </svg>
      <div className="dashboard-globe-controls"><button type="button" className="admin-quiet" aria-pressed={rotate} onClick={()=>setRotate(x=>!x)}>{rotate?"Pause":"Rotate"}</button><label>Longitude<input aria-label="Rotate globe longitude" type="range" min="-180" max="180" value={((angle+540)%360)-180} onChange={e=>{setRotate(false);setAngle(Number(e.target.value));}}/></label></div>
    </div>
    <div className="dashboard-country-list"><span className="dashboard-muted">Order destinations · country level</span>{countries.length?countries.map(c=><button type="button" key={c.code} className="dashboard-country" aria-pressed={selected===c.code} disabled={!locations[c.code]} onClick={()=>{setSelected(c.code);setAngle(locations[c.code][1]);setRotate(false);}}><span>{countryName(c.code)}</span><strong>{c.count}</strong></button>):<p className="dashboard-muted">No country data in recent orders.</p>}{unknownCountry>0?<p className="dashboard-muted">{unknownCountry} orders without a country.</p>:null}{unmapped>0?<p className="dashboard-muted">{unmapped} orders have listed countries without globe markers.</p>:null}<p className="dashboard-muted">Approximate markers, not customer addresses or live visitor positions.</p></div>
  </div>;
}
