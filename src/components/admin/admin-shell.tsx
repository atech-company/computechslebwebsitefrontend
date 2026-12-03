"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Boxes, FilePenLine, LayoutDashboard, PackageSearch, ReceiptText, Settings, TicketPercent, UsersRound } from "lucide-react";
import type { AdminUser } from "@/lib/admin/auth";

const nav = [
  ["Overview", "/admin", LayoutDashboard], ["Orders", "/admin/orders", ReceiptText], ["Products", "/admin/products", PackageSearch], ["Inventory", "/admin/inventory", Boxes], ["Customers", "/admin/customers", UsersRound], ["Coupons", "/admin/coupons", TicketPercent], ["Pages", "/admin/pages", FilePenLine],
] as const;

export function AdminShell({ user, children }: { user: AdminUser; children: React.ReactNode }) {
  const path = usePathname(); const router = useRouter();
  async function logout() { await fetch("/api/admin/auth/logout", { method: "POST" }); router.replace("/admin/login"); router.refresh(); }
  return <div className="admin-app"><aside className="admin-sidebar"><Link href="/admin" className="admin-brand"><span>CT</span><b>COMPUTECHS</b></Link><nav>{nav.filter(([label]) => label !== "Pages" || user.role !== "manager").map(([label, href, Icon]) => <Link key={href} href={href} className={`admin-nav ${path === href ? "active" : ""}`}><Icon size={18}/>{label}</Link>)}</nav><div className="mt-auto"><Link href="/admin/settings" className="admin-nav"><Settings size={18}/>Settings</Link><button className="admin-user" onClick={logout}><span>{user.displayName.slice(0, 1).toUpperCase()}</span><i><b>{user.displayName}</b><small>{user.role}</small></i></button></div></aside><main className="admin-main"><header className="admin-topbar"><div><p className="admin-kicker">WORKSPACE</p><h1>{nav.find(([, href]) => href === path)?.[0] || "Settings"}</h1></div><div className="admin-live"><span/>Live WooCommerce connection</div></header>{children}</main></div>;
}
