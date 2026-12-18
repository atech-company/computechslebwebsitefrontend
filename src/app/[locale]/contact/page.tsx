import { setRequestLocale } from "next-intl/server";
import Link from "next/link";
import { MessageCircle, Mail, Phone, MapPin, Clock, Star, Headphones } from "lucide-react";
import { getContact, listReviews } from "@/lib/admin/customer-feedback";
import { getSessionUser } from "@/lib/auth/session";
import { FeedbackForm } from "@/components/account/feedback-form";
import { adminDatabaseConfigured } from "@/lib/admin/db";

type Props = { params: Promise<{ locale: string }> };
export const dynamic = "force-dynamic";
export default async function ContactPage({params}:Props) {
 const {locale}=await params; setRequestLocale(locale);
 const [contact,reviews,user]=await Promise.all([getContact(),listReviews(),getSessionUser()]);
 const ar=locale==="ar";
 const t=(en:string,arabic:string)=>ar?arabic:en;
 const cards=[
  {icon:MessageCircle,title:"WhatsApp",value:contact.whatsapp,href:"https://wa.me/"+contact.whatsapp},
  {icon:Mail,title:t("Email","البريد الإلكتروني"),value:contact.email,href:"mailto:"+contact.email},
  {icon:Phone,title:t("Phone","الهاتف"),value:contact.phone,href:"tel:"+contact.phone.replace(/[^+0-9]/g,"")},
  {icon:MapPin,title:t("Visit us","زورونا"),value:contact.address,href:""},
  {icon:Clock,title:t("Opening hours","ساعات العمل"),value:contact.hours,href:""},
 ].filter(c=>c.value);
 return <main className="mx-auto max-w-7xl space-y-14 px-4 py-10 sm:px-6 lg:py-16">
  <section className="relative overflow-hidden rounded-[2rem] bg-slate-950 px-7 py-16 text-white shadow-xl sm:px-14 sm:py-24">
   <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_#2563eb55,_transparent_65%)]"/>
   <div className="relative max-w-3xl"><span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs uppercase tracking-widest"><Headphones size={16}/> Computechs support</span>
    <h1 className="mt-7 text-4xl font-bold tracking-tight sm:text-6xl">{contact.heading}</h1><p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-300">{contact.description}</p>
    {contact.whatsapp&&<a className="mt-8 inline-flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-3 font-semibold text-slate-950 transition hover:bg-emerald-400" href={"https://wa.me/"+contact.whatsapp}><MessageCircle size={20}/> {t("Chat with us","تواصل معنا")}</a>}
   </div>
  </section>
  <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{cards.map(({icon:Icon,title,value,href})=><article key={title} className="rounded-3xl border border-border bg-card p-6 shadow-sm transition hover:-translate-y-1"><Icon className="mb-5 text-blue-500" size={26}/><h2 className="font-semibold">{title}</h2>{href?<a className="mt-2 block break-words text-muted hover:underline" href={href}>{value}</a>:<p className="mt-2 whitespace-pre-line text-muted">{value}</p>}</article>)}</section>
  {adminDatabaseConfigured()&&<section className="grid gap-8 lg:grid-cols-2"><div><h2 className="text-3xl font-bold">{t("Send us a message","أرسل لنا رسالة")}</h2><p className="mt-3 text-muted">{t("Product advice, orders, warranty or general enquiries.","استفسارات المنتجات والطلبات والضمان.")}</p></div><FeedbackForm mode="contact" locale={locale}/></section>}
  <section id="reviews" className="space-y-7 border-t border-border pt-12"><div><p className="text-sm font-semibold uppercase tracking-widest text-blue-500">{t("Customer stories","آراء العملاء")}</p><h2 className="mt-2 text-3xl font-bold">{t("Your experience matters","رأيك يهمنا")}</h2></div>
   {reviews.length>0?<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{reviews.map((r,i)=><article key={i} className="rounded-3xl border border-border p-6"><div className="flex gap-1" aria-label={r.rating+" out of 5"}>{Array.from({length:5},(_,j)=><Star key={j} size={17} className={j<r.rating?"fill-amber-400 text-amber-400":"text-muted"}/>)}</div><p className="mt-4 whitespace-pre-wrap break-words">{r.message}</p><p className="mt-5 text-sm font-medium">{r.display_name}</p></article>)}</div>:<p className="text-muted">{t("No published reviews yet.","لا توجد تقييمات منشورة بعد.")}</p>}
   {adminDatabaseConfigured()&&(user?<FeedbackForm mode="review" locale={locale}/>:<Link className="inline-flex rounded-full bg-blue-600 px-6 py-3 font-semibold text-white" href={"/"+locale+"/account/login"}>{t("Sign in to write a review","سجّل الدخول لإضافة تقييم")}</Link>)}
  </section>
 </main>;
}
