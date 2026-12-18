import "server-only";
import type { RowDataPacket } from "mysql2/promise";
import { z } from "zod";
import { adminDatabaseConfigured, getAdminDb } from "@/lib/admin/db";
import { getDocument, saveDocument } from "@/lib/admin/documents";

export const contactSchema = z.object({
  heading: z.string().trim().min(1).max(120),
  description: z.string().trim().max(1000),
  headingAr: z.string().trim().max(120).default(""),
  descriptionAr: z.string().trim().max(1000).default(""),
  email: z.union([z.literal(""), z.email()]),
  phone: z.string().trim().max(60).regex(/^[+0-9 ()-]*$/),
  whatsapp: z.string().trim().regex(/^\d{0,16}$/),
  address: z.string().trim().max(300),
  hours: z.string().trim().max(300),
});
export const contactDefaults = {
  heading: "Let's get in touch.",
  description: "Need help choosing your next laptop, tracking an order or arranging warranty support? Our team is here to help.",
  headingAr: "لنتواصل معاً.", descriptionAr: "هل تحتاج إلى مساعدة في اختيار جهازك أو متابعة طلبك أو الاستفسار عن الضمان؟ فريقنا هنا لمساعدتك.",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "computechs@computechs.shop", phone: "", whatsapp: (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "").replace(/\D/g, "").slice(0,16), address: "", hours: "",
};
export async function getContact() {
  if (!adminDatabaseConfigured()) return contactDefaults;
  const doc = await getDocument("setting", "contact");
  const result = contactSchema.safeParse(doc?.body);
  return result.success ? result.data : contactDefaults;
}
export async function saveContact(form: FormData, actorId: number) {
  const body = contactSchema.parse(Object.fromEntries(form.entries()));
  return saveDocument({kind:"setting",key:"contact",title:"Contact page",status:"published",body},actorId);
}
let schema: Promise<void> | undefined;
export async function ensureFeedback() {
  if (!schema) schema = (async () => {
    await getAdminDb().query(`CREATE TABLE IF NOT EXISTS customer_store_reviews (
      customer_id BIGINT UNSIGNED NOT NULL PRIMARY KEY,
      display_name VARCHAR(120) NOT NULL,
      rating TINYINT UNSIGNED NOT NULL,
      message VARCHAR(2000) NOT NULL,
      status ENUM('pending','approved','hidden') NOT NULL DEFAULT 'pending',
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX review_status (status,updated_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
    await getAdminDb().query(`CREATE TABLE IF NOT EXISTS customer_contact_messages (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(120) NOT NULL, email VARCHAR(190) NOT NULL,
      subject VARCHAR(150) NOT NULL, message VARCHAR(2000) NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      is_read BOOLEAN NOT NULL DEFAULT FALSE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  })().catch(error => { schema = undefined; throw error; });
  await schema;
}
type Review = RowDataPacket & {customer_id:number;display_name:string;rating:number;message:string;status:"pending"|"approved"|"hidden"};
type Message = RowDataPacket & {id:number;name:string;email:string;subject:string;message:string;is_read:number};
export async function listReviews(publicOnly = true) {
  if (!adminDatabaseConfigured()) return [];
  await ensureFeedback();
  const [rows] = await getAdminDb().query<Review[]>(publicOnly ? "SELECT display_name,rating,message FROM customer_store_reviews WHERE status='approved' ORDER BY updated_at DESC LIMIT 50" : "SELECT customer_id,display_name,rating,message,status FROM customer_store_reviews ORDER BY updated_at DESC LIMIT 200");
  return rows;
}
export async function listMessages() {
  await ensureFeedback();
  const [rows] = await getAdminDb().query<Message[]>("SELECT id,name,email,subject,message,is_read FROM customer_contact_messages ORDER BY id DESC LIMIT 200");
  return rows;
}
export const reviewSchema = z.object({rating:z.coerce.number().int().min(1).max(5),message:z.string().trim().min(5).max(2000)});
export const messageSchema = z.object({name:z.string().trim().min(2).max(120),email:z.email().max(190),subject:z.string().trim().min(2).max(150),message:z.string().trim().min(10).max(2000)});
