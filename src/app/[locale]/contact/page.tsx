import { FadeIn } from "@/components/animations/fade-in";
import { setRequestLocale } from "next-intl/server";
import Link from "next/link";
import { MessageCircle, Mail, Phone, MapPin, Clock, Star, Headphones } from "lucide-react";
import { getContact, listReviews } from "@/lib/admin/customer-feedback";
import { getSessionUser } from "@/lib/auth/session";
import { FeedbackForm } from "@/components/account/feedback-form";
import { adminDatabaseConfigured } from "@/lib/admin/db";
import { localizedAlternates } from "@/lib/seo";

type Props = { params: Promise<{ locale: string }> };
export const dynamic = "force-dynamic";
export async function generateMetadata({params}:Props){const {locale}=await params;return {title:locale==="ar"?"تواصل معنا":"Contact Us",description:locale==="ar"?"تواصل مع فريق كمبيوتركس":"Contact Computechs for product advice, orders and support.",alternates:localizedAlternates(locale,"/contact")};}
export default async function ContactPage({params}:Props) {
 const {locale}=await params; setRequestLocale(locale);
 const [contact,reviews,user]=await Promise.all([getContact(),listReviews().catch(()=>[]),getSessionUser()]);
 const ar=locale==="ar";
 const t=(en:string,arabic:string)=>ar?arabic:en;
 const cards=[
  {icon:MessageCircle,title:"WhatsApp",value:contact.whatsapp,href:"https://wa.me/"+contact.whatsapp},
  {icon:Mail,title:t("Email","البريد الإلكتروني"),value:contact.email,href:"mailto:"+contact.email},
  {icon:Phone,title:t("Phone","الهاتف"),value:contact.phone,href:"tel:"+contact.phone.replace(/[^+0-9]/g,"")},
  {icon:MapPin,title:t("Visit us","زورونا"),value:contact.address,href:""},
  {icon:Clock,title:t("Opening hours","ساعات العمل"),value:contact.hours,href:""},
 ].filter(c=>c.value);
 return <main className="site-container space-y-14 py-10 lg:py-16">
  <section className="relative overflow-hidden rounded-[2rem] bg-slate-950 px-7 py-16 text-white shadow-xl sm:px-14 sm:py-24">
   <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_#2563eb55,_transparent_65%)]"/>
   <div className="relative max-w-3xl"><span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs uppercase tracking-widest"><Headphones size={16}/> Computechs support</span>
    <h1 className="mt-7 text-4xl font-bold tracking-tight sm:text-6xl">{ar?contact.headingAr||contact.heading:contact.heading}</h1><p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-300">{ar?contact.descriptionAr||contact.description:contact.description}</p>
    {contact.whatsapp&&<a className="mt-8 inline-flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-3 font-semibold text-slate-950 transition hover:bg-emerald-400" href={"https://wa.me/"+contact.whatsapp}><MessageCircle size={20}/> {t("Chat with us","تواصل معنا")}</a>}
    {adminDatabaseConfigured()&&<a href="#send-message" className="ms-3 mt-4 inline-flex rounded-full border border-white/25 px-6 py-3 font-semibold text-white hover:bg-white/10">{t("Send a message","أرسل رسالة")}</a>}
   </div>
  </section>
  <FadeIn><section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{cards.map(({icon:Icon,title,value,href})=><article key={title} className="rounded-3xl border border-border bg-card p-6 shadow-sm transition hover:-translate-y-1"><Icon className="mb-5 text-blue-500" size={26}/><h2 className="font-semibold">{title}</h2>{href?<a className="mt-2 block break-words text-muted hover:underline" href={href}>{value}</a>:<p className="mt-2 whitespace-pre-line text-muted">{value}</p>}</article>)}</section></FadeIn>
  {adminDatabaseConfigured()&&<section id="send-message" className="grid scroll-mt-28 gap-8 rounded-3xl border border-border bg-card p-6 sm:p-10 lg:grid-cols-2"><div><h2 className="text-3xl font-bold">{t("Send us a message","أرسل لنا رسالة")}</h2><p className="mt-3 text-muted">{t("Product advice, orders, warranty or general enquiries.","استفسارات المنتجات والطلبات والضمان.")}</p><div className="mt-8 space-y-4">{[t("Product selection and specifications","اختيار المنتجات والمواصفات"),t("Order and delivery questions","الطلبات والتوصيل"),t("Warranty and after-sales enquiries","الضمان وخدمات ما بعد البيع")].map(topic=><p key={topic} className="flex items-center gap-3 rounded-xl border border-border p-4"><MessageCircle size={18} className="shrink-0 text-blue-500"/>{topic}</p>)}</div></div><FeedbackForm mode="contact" locale={locale}/></section>}
  <section className="rounded-3xl border border-border p-6 sm:p-10"><h2 className="text-2xl font-bold">{t("Frequently asked questions","الأسئلة الشائعة")}</h2><div className="mt-5 divide-y divide-border">{[[t("How can I check availability?","كيف أتحقق من توفر المنتج؟"),t("Check the product page or contact us to confirm availability before ordering.","تحقق من صفحة المنتج أو تواصل معنا لتأكيد التوفر قبل الطلب.")],[t("How do I get help with an order?","كيف أحصل على مساعدة بشأن طلبي؟"),t("Send us your order number and a short description of your question.","أرسل رقم طلبك ووصفاً مختصراً لاستفسارك.")],[t("Can you help me choose a laptop?","هل يمكنكم مساعدتي في اختيار حاسوب؟"),t("Tell us your budget and what you plan to use it for so we can help you compare options.","أخبرنا بميزانيتك واستخدامك المتوقع لنساعدك في مقارنة الخيارات.")]].map(([q,a])=><details key={q} className="py-4"><summary className="cursor-pointer font-semibold">{q}</summary><p className="mt-3 text-muted">{a}</p></details>)}</div><Link href={"/"+locale+"/about"} className="mt-6 inline-block font-semibold text-blue-500 hover:underline">{t("Learn more about Computechs","تعرّف على كمبيوتركس")}</Link></section>
  <section id="reviews" className="space-y-7 border-t border-border pt-12"><div><p className="text-sm font-semibold uppercase tracking-widest text-blue-500">{t("Customer stories","آراء العملاء")}</p><h2 className="mt-2 text-3xl font-bold">{t("Your experience matters","رأيك يهمنا")}</h2></div>
   {reviews.length>0?<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{reviews.map((r,i)=><article key={i} className="rounded-3xl border border-border p-6"><div className="flex gap-1" aria-label={r.rating+" out of 5"}>{Array.from({length:5},(_,j)=><Star key={j} size={17} className={j<r.rating?"fill-amber-400 text-amber-400":"text-muted"}/>)}</div><p className="mt-4 whitespace-pre-wrap break-words">{r.message}</p><p className="mt-5 text-sm font-medium">{r.display_name}</p></article>)}</div>:<p className="text-muted">{t("No published reviews yet.","لا توجد تقييمات منشورة بعد.")}</p>}
   {adminDatabaseConfigured()&&(user?<FeedbackForm mode="review" locale={locale}/>:<Link className="inline-flex rounded-full bg-blue-600 px-6 py-3 font-semibold text-white" href={"/"+locale+"/account/login"}>{t("Sign in to write a review","سجّل الدخول لإضافة تقييم")}</Link>)}
  </section>
 </main>;
}
