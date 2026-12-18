"use client";
import { useState } from "react";
import { Laptop,Monitor,Cpu,Keyboard,Headphones,Tablet,Network,PackageOpen } from "lucide-react";
import type { MegaMenuCategory } from "@/components/layout/mega-menu";
export function CategoryThumbnail({category,className=""}:{category:MegaMenuCategory;className?:string}){
 const [failed,setFailed]=useState<string|null>(null);
 const src=category.image?.src;
 const slug=category.slug.toLowerCase();
 const Icon=/laptop|macbook/.test(slug)?Laptop:/monitor|screen/.test(slug)?Monitor:/cpu|graphic|component/.test(slug)?Cpu:/keyboard|accessor/.test(slug)?Keyboard:/headphone|audio/.test(slug)?Headphones:/tablet/.test(slug)?Tablet:/network/.test(slug)?Network:PackageOpen;
 return <span aria-hidden="true" className={"relative grid shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-white "+className}>{src&&failed!==src?
 // eslint-disable-next-line @next/next/no-img-element
 <img src={src} alt="" loading="lazy" decoding="async" className="h-full w-full object-contain p-1" onError={()=>setFailed(src)}/>:<Icon className="h-7 w-7 text-slate-500" strokeWidth={1.5}/>}</span>;
}
