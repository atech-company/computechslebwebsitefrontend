import "server-only";
import type { RowDataPacket } from "mysql2/promise";
import { adminDatabaseConfigured,getAdminDb } from "@/lib/admin/db";
import { getRuntimeStoreControlSettings } from "@/lib/admin/store-control";
let migration:Promise<void>|undefined;
export async function ensureProductReviews(){
 if(!migration)migration=getAdminDb().query(`CREATE TABLE IF NOT EXISTS customer_product_reviews (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 source VARCHAR(32) NOT NULL, product_id BIGINT UNSIGNED NOT NULL,
 product_name VARCHAR(250) NOT NULL, product_slug VARCHAR(250) NOT NULL,
 customer_id BIGINT UNSIGNED NOT NULL, display_name VARCHAR(120) NOT NULL,
 rating TINYINT UNSIGNED NOT NULL, message VARCHAR(2000) NOT NULL,
 status ENUM('pending','approved','hidden') NOT NULL DEFAULT 'pending',
 updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 UNIQUE KEY one_review (source,product_id,customer_id),
 KEY product_status (source,product_id,status,updated_at)
 ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`).then(()=>{}).catch(e=>{migration=undefined;throw e;});
 await migration;
}
type Review=RowDataPacket & {id:number;product_name:string;product_slug:string;display_name:string;rating:number;message:string;status:string};
type Summary=RowDataPacket & {total:number;average:number};
export async function getProductReviews(productId:number){
 const empty={reviews:[] as Review[],count:0,average:0,available:false};
 if(!adminDatabaseConfigured())return empty;
 try{
 await ensureProductReviews();
 const source=(await getRuntimeStoreControlSettings()).primarySource;
 const db=getAdminDb();
 const [[reviews],[summary]]=await Promise.all([
 db.execute<Review[]>("SELECT id,display_name,rating,message FROM customer_product_reviews WHERE source=? AND product_id=? AND status='approved' ORDER BY updated_at DESC LIMIT 50",[source,productId]),
 db.execute<Summary[]>("SELECT COUNT(*) AS total, COALESCE(AVG(rating),0) AS average FROM customer_product_reviews WHERE source=? AND product_id=? AND status='approved'",[source,productId])
 ]);
 return {reviews,count:Number(summary[0]?.total||0),average:Number(summary[0]?.average||0),available:true};
 }catch{return empty;}
}
export async function listProductReviews(){
 await ensureProductReviews();
 const [rows]=await getAdminDb().query<Review[]>("SELECT id,product_name,product_slug,display_name,rating,message,status FROM customer_product_reviews ORDER BY (status='pending') DESC,updated_at DESC LIMIT 200");
 return rows;
}
