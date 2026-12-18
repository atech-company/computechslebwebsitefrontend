"use client";
import { useState } from "react";
import { Star } from "lucide-react";
export function FeedbackForm({mode,locale,productSlug}:{mode:"contact"|"review"|"product-review";locale:string;productSlug?:string}) {
 const [rating,setRating]=useState(5);
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState("");
 const ar=locale==="ar"; const t=(en:string,a:string)=>ar?a:en;
 const input="w-full rounded-xl border border-border bg-transparent p-3";
 return <form className="space-y-4 rounded-3xl border border-border p-6 shadow-sm" onSubmit={async e=>{
  e.preventDefault(); const form=e.currentTarget; if(busy)return; setBusy(true);setNotice("");
  try{const body={...Object.fromEntries(new FormData(form)),rating,productSlug};const res=await fetch("/api/feedback/"+mode,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
   if(!res.ok){setNotice(res.status===401?t("Please sign in first.","سجّل الدخول أولاً."):t("Unable to submit. Please check your details and try again.","تعذر الإرسال. يرجى المحاولة مجدداً."));return;}
   form.reset();setNotice(mode!=="contact"?t("Thank you! Your review is pending approval.","شكراً! تقييمك بانتظار الموافقة."):t("Your message has been received.","تم استلام رسالتك."));
  }catch{setNotice(t("Connection error. Try again.","حدث خطأ في الاتصال."));}finally{setBusy(false);}
 }}>
 {mode==="contact"?<><label className="block">{t("Name","الاسم")}<input className={input} name="name" required minLength={2} maxLength={120}/></label><label className="block">{t("Email","البريد الإلكتروني")}<input className={input} type="email" name="email" required maxLength={190}/></label><label className="block">{t("Subject","الموضوع")}<input className={input} name="subject" required minLength={2} maxLength={150}/></label><input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true"/></>:<><h3 className="text-xl font-semibold">{mode==="product-review"?t("Review this product","قيّم هذا المنتج"):t("Write a store review","أضف تقييمك للمتجر")}</h3><div className="flex gap-2" role="group" aria-label={t("Rating","التقييم")}>{[1,2,3,4,5].map(n=><button key={n} type="button" aria-label={n+" / 5"} aria-pressed={rating===n} onClick={()=>setRating(n)}><Star size={30} className={n<=rating?"fill-amber-400 text-amber-400":"text-muted"}/></button>)}</div><p className="text-sm text-muted">{t("Your first name and review will be public after approval. Submitting again replaces your previous review.","سيظهر اسمك الأول وتقييمك بعد الموافقة. إرسال تقييم جديد يستبدل السابق.")}</p></>}
 <label className="block">{mode!=="contact"?t("Your review","تقييمك"):t("Message","الرسالة")}<textarea name="message" className={input} rows={5} minLength={mode!=="contact"?5:10} maxLength={2000} required/></label>
 <button disabled={busy} className="rounded-full bg-blue-600 px-6 py-3 font-semibold text-white disabled:opacity-50">{busy?t("Sending…","جارٍ الإرسال…"):t("Submit","إرسال")}</button>
 {notice&&<p role="status" className="text-sm">{notice}</p>}
 </form>;
}
