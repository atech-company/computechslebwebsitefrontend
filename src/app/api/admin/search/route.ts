import { z } from "zod";
import { getAdminSession } from "@/lib/admin/auth";
import { getAdminCustomers, getAdminOrders, getAdminProducts } from "@/lib/admin/commerce";
import { canAccess } from "@/lib/admin/permissions";
import { jsonError, jsonOk } from "@/lib/api-response";

type SearchResult = {
  kind: "order" | "product" | "customer";
  title: string;
  subtitle: string;
  href: string;
};

export async function GET(request: Request) {
  try {
    const user = await getAdminSession();
    if (!user) return jsonOk({ message: "Sign in required" }, { status: 401 });
    const query = z.string().trim().min(2).max(80).parse(new URL(request.url).searchParams.get("q"));
    const needle = query.toLowerCase();
    const tasks = await Promise.allSettled([
      canAccess(user.role, "orders") ? getAdminOrders() : Promise.resolve([]),
      canAccess(user.role, "products") ? getAdminProducts() : Promise.resolve([]),
      canAccess(user.role, "customers") ? getAdminCustomers() : Promise.resolve([]),
    ]);
    const orders = tasks[0].status === "fulfilled" ? tasks[0].value : [];
    const products = tasks[1].status === "fulfilled" ? tasks[1].value : [];
    const customers = tasks[2].status === "fulfilled" ? tasks[2].value : [];
    const results: SearchResult[] = [
      ...orders
        .filter((order) => `${order.number} ${order.billing.first_name} ${order.billing.last_name} ${order.billing.email}`.toLowerCase().includes(needle))
        .slice(0, 5)
        .map((order) => ({ kind: "order" as const, title: `Order #${order.number}`, subtitle: `${order.billing.first_name} ${order.billing.last_name} · ${order.currency} ${order.total}`, href: `/admin/orders?q=${encodeURIComponent(order.number)}` })),
      ...products
        .filter((product) => `${product.name} ${product.sku}`.toLowerCase().includes(needle))
        .slice(0, 5)
        .map((product) => ({ kind: "product" as const, title: product.name, subtitle: product.sku || `Product #${product.id}`, href: `/admin/products?q=${encodeURIComponent(product.sku || product.name)}` })),
      ...customers
        .filter((customer) => `${customer.first_name} ${customer.last_name} ${customer.email}`.toLowerCase().includes(needle))
        .slice(0, 5)
        .map((customer) => ({ kind: "customer" as const, title: `${customer.first_name} ${customer.last_name}`.trim() || customer.email, subtitle: customer.email, href: `/admin/customers?q=${encodeURIComponent(customer.email)}` })),
    ];
    return jsonOk({ results: results.slice(0, 12) });
  } catch (error) { return jsonError(error); }
}
