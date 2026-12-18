import "server-only";
import { z } from "zod";
import { adminDatabaseConfigured } from "@/lib/admin/db";
import { getDocument,saveDocument } from "@/lib/admin/documents";

const defaults={
 heading:"Technology for the way you live.",
 description:"Computechs is a Lebanon-based electronics retailer helping you find technology for work, learning, gaming and everyday life.",
 story:"We believe choosing technology should be straightforward. From laptops and monitors to PC components and accessories, our goal is to help you discover products that match your needs.",
 mission:"Make technology easier to explore, compare and choose.",
 headingAr:"تكنولوجيا تناسب أسلوب حياتك.",
 descriptionAr:"كمبيوتركس متجر إلكترونيات في لبنان يساعدك في اختيار التكنولوجيا المناسبة للعمل والتعلم والألعاب والحياة اليومية.",
 storyAr:"نؤمن بأن اختيار التكنولوجيا يجب أن يكون سهلاً. من الحواسيب المحمولة والشاشات إلى قطع الكمبيوتر والملحقات، نسعى لمساعدتك في العثور على المنتجات التي تناسب احتياجاتك.",
 missionAr:"نجعل اكتشاف التكنولوجيا ومقارنتها واختيارها أسهل.",
};
const schema=z.object({heading:z.string().trim().min(1).max(160),description:z.string().trim().min(1).max(1500),story:z.string().trim().max(3000),mission:z.string().trim().max(1500),headingAr:z.string().trim().max(160),descriptionAr:z.string().trim().max(1500),storyAr:z.string().trim().max(3000),missionAr:z.string().trim().max(1500)});
export async function getAbout(){
 if(!adminDatabaseConfigured())return defaults;
 const doc=await getDocument("setting","about");
 const result=schema.safeParse({...defaults,...(doc?.body && typeof doc.body==="object"?doc.body:{})});
 return result.success?result.data:defaults;
}
export async function saveAbout(form:FormData,actorId:number){
 const body=schema.parse(Object.fromEntries(form.entries()));
 return saveDocument({kind:"setting",key:"about",title:"About Us",status:"published",body},actorId);
}
