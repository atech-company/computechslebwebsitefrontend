import { getAdminProducts } from "@/lib/admin/commerce";
import { ProductWorkspace } from "@/components/admin/product-workspace";
export default async function ProductsPage() { const products = await getAdminProducts(); return <ProductWorkspace initial={products}/>; }
