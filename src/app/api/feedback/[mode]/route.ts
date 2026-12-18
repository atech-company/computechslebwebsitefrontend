import { getProductBySlug } from "@/lib/woocommerce/products";
import { getRuntimeStoreControlSettings } from "@/lib/admin/store-control";
import { ensureProductReviews } from "@/lib/admin/product-reviews";
import { rateLimit } from "@/lib/auth/rate-limit";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { ensureFeedback, reviewSchema, messageSchema } from "@/lib/admin/customer-feedback";
import { getAdminDb, adminDatabaseConfigured } from "@/lib/admin/db";
export async function POST(request:Request,{params}:{params:Promise<{mode:string}>}) {
 const {mode}=await params;
 if(!["contact","review","product-review"].includes(mode))return NextResponse.json({ok:false},{status:404});
 if(!adminDatabaseConfigured())return NextResponse.json({ok:false},{status:503});
 if(!request.headers.get("content-type")?.includes("application/json"))return NextResponse.json({ok:false},{status:415});
 const origin=request.headers.get("origin");
 if(origin&&new URL(origin).host!==request.headers.get("host"))return NextResponse.json({ok:false},{status:403});
 try {
  const raw=await request.text();if(raw.length>15000)return NextResponse.json({ok:false},{status:413});
  const body=JSON.parse(raw);
  if(mode==="review"||mode==="product-review"){
   const user=await getSessionUser();if(!user)return NextResponse.json({ok:false},{status:401});
   const parsed=reviewSchema.safeParse(body);if(!parsed.success)return NextResponse.json({ok:false},{status:400});
   if(mode==="product-review"){
    if(!rateLimit("product-review:"+user.id,20,3600000).ok)return NextResponse.json({ok:false},{status:429});
    if(typeof body.productSlug!=="string"||body.productSlug.length>250)return NextResponse.json({ok:false},{status:400});
    const product=await getProductBySlug(body.productSlug);
    if(!product||product.slug!==body.productSlug)return NextResponse.json({ok:false},{status:404});
    const source=(await getRuntimeStoreControlSettings()).primarySource;
    await ensureProductReviews();
    await getAdminDb().execute("INSERT INTO customer_product_reviews (source,product_id,product_name,product_slug,customer_id,display_name,rating,message,status) VALUES (?,?,?,?,?,?,?,?,'pending') ON DUPLICATE KEY UPDATE product_name=VALUES(product_name),product_slug=VALUES(product_slug),display_name=VALUES(display_name),rating=VALUES(rating),message=VALUES(message),status='pending'",[source,product.id,product.name.slice(0,250),product.slug,user.id,(user.firstName||"Customer").slice(0,120),parsed.data.rating,parsed.data.message]);
    return NextResponse.json({ok:true});
   }
   await ensureFeedback();await getAdminDb().execute("INSERT INTO customer_store_reviews (customer_id,display_name,rating,message,status) VALUES (?,?,?,?,'pending') ON DUPLICATE KEY UPDATE display_name=VALUES(display_name),rating=VALUES(rating),message=VALUES(message),status='pending'",[user.id,(user.firstName||"Customer").slice(0,120),parsed.data.rating,parsed.data.message]);
  }else{
   if(body.website)return NextResponse.json({ok:true});
   const parsed=messageSchema.safeParse(body);if(!parsed.success)return NextResponse.json({ok:false},{status:400});
   await ensureFeedback();const d=parsed.data;
   await getAdminDb().execute("INSERT INTO customer_contact_messages (name,email,subject,message) VALUES (?,?,?,?)",[d.name,d.email,d.subject,d.message]);
  }
  return NextResponse.json({ok:true});
 }catch{return NextResponse.json({ok:false},{status:500});}
}
