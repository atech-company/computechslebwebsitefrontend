import { PageBuilder } from "@/components/admin/page-builder";
import { listAdminPages } from "@/lib/admin/pages";
export default async function PagesPage() { return <div className="admin-content"><PageBuilder initial={await listAdminPages()}/></div>; }
