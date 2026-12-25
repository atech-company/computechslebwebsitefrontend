import { createCustomer, editCustomer, removeCustomer, listCustomers, CommerceConflict } from "@/lib/admin/commerce-crud";
import { canManageCommerce, customerFields, customerUpdate, deleteRecord, parseListQuery } from "@/lib/admin/commerce-crud-schema";
import { getAdminSession, writeAudit } from "@/lib/admin/auth";
import { canAccess } from "@/lib/admin/permissions";
import { jsonError,jsonOk } from "@/lib/api-response";
const noStore={headers:{"Cache-Control":"private, no-store"}};
const denied=()=>jsonOk({message:"Permission denied"},{status:403,...noStore});
const invalid=(message="Invalid information.")=>jsonOk({message},{status:400,...noStore});
function failure(error:unknown){return error instanceof CommerceConflict?jsonOk({message:error.message},{status:409,...noStore}):jsonError(error);}
async function audit(actor:number,action:string,id:number){try{await writeAudit(actor,action,"customer",String(id));return undefined;}catch{return "Saved in WooCommerce, but the audit log could not be written.";}}

export async function GET(request:Request){try{const user=await getAdminSession();if(!user)return jsonOk({message:"Sign in required"},{status:401,...noStore});if(!canAccess(user.role,"customers"))return denied();let filters;try{filters=parseListQuery(request.url);}catch{return invalid("Invalid list filters.");}const result=await listCustomers(filters.page,filters.q);return jsonOk({...result,customers:result.items},noStore);}catch(error){return failure(error);}}
export async function POST(request:Request){try{const user=await getAdminSession();if(!user||!canManageCommerce(user.role))return denied();const input=customerFields.safeParse(await request.json().catch(()=>null));if(!input.success)return invalid();const customer=await createCustomer(input.data);const warning=await audit(user.id,"customer.created",customer.id);return jsonOk({customer,warning},{status:201,...noStore});}catch(error){return failure(error);}}
export async function PATCH(request:Request){try{const user=await getAdminSession();if(!user||!canManageCommerce(user.role))return denied();const input=customerUpdate.safeParse(await request.json().catch(()=>null));if(!input.success)return invalid();const {id,...fields}=input.data;const customer=await editCustomer(id,fields);const warning=await audit(user.id,"customer.updated",id);return jsonOk({customer,warning},noStore);}catch(error){return failure(error);}}
export async function DELETE(request:Request){try{const user=await getAdminSession();if(!user||user.role!=="owner")return denied();const input=deleteRecord.safeParse(await request.json().catch(()=>null));if(!input.success)return invalid("Invalid customer ID.");await removeCustomer(input.data.id);const warning=await audit(user.id,"customer.deleted",input.data.id);return jsonOk({deleted:true,warning},noStore);}catch(error){return failure(error);}}
