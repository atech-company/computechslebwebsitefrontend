"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Activity, BarChart3, Bell, Boxes, Code2, Command, ExternalLink, FilePenLine, FolderTree, Layers, LayoutDashboard, Megaphone, PackageSearch, Palette, ReceiptText, Search, Settings, Share2, TicketPercent, UserCog, UsersRound } from "lucide-react";
import type { AdminUser } from "@/lib/admin/auth";
import { canAccess, roleLabel, type Workspace } from "@/lib/admin/permissions";

const groups: Array<{ label: string; items: Array<[string, string, Workspace, typeof LayoutDashboard]> }> = [
  { label: "OPERATIONS", items: [["Home", "/admin", "home", LayoutDashboard], ["Orders", "/admin/orders", "orders", ReceiptText], ["Products", "/admin/products", "products", PackageSearch], ["Categories", "/admin/categories", "categories", FolderTree], ["Brands", "/admin/brands", "brands", Layers], ["Collections", "/admin/collections", "collections", Layers], ["Inventory", "/admin/inventory", "inventory", Boxes], ["Customers", "/admin/customers", "customers", UsersRound], ["Discounts", "/admin/coupons", "discounts", TicketPercent]] },
  { label: "STOREFRONT", items: [["Contact & Reviews", "/admin/feedback", "products", FilePenLine], ["Content", "/admin/pages", "content", FilePenLine], ["Theme", "/admin/theme", "theme", Palette], ["Code", "/admin/code", "code", Code2]] },
  { label: "GROWTH", items: [["Marketing", "/admin/marketing", "marketing", Megaphone], ["Sales channels", "/admin/channels", "channels", Share2], ["Analytics", "/admin/analytics", "analytics", BarChart3]] },
  { label: "CONTROL", items: [["Staff", "/admin/staff", "staff", UserCog], ["Settings", "/admin/settings", "settings", Settings], ["Activity", "/admin/activity", "activity", Activity]] },
];

export function AdminShell({ user, wpAdminUrl, children }: { user: AdminUser; wpAdminUrl: string; children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [commandOpen, setCommandOpen] = useState(false);
  const [query, setQuery] = useState("");
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setCommandOpen(true); }
      if (event.key === "Escape") setCommandOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  async function logout() { await fetch("/api/admin/auth/logout", { method: "POST" }); router.replace("/admin/login"); router.refresh(); }
  const visible = groups.map((group) => ({ ...group, items: group.items.filter((item) => canAccess(user.role, item[2])) })).filter((group) => group.items.length);
  const flat = visible.flatMap((group) => group.items);
  const commands = flat.filter(([label]) => label.toLowerCase().includes(query.toLowerCase()));
  const current = flat.find(([, href]) => href === "/admin" ? path === href : path === href || path.startsWith(`${href}/`));
  return <div className="admin-app"><aside className="admin-sidebar"><Link href="/admin" className="admin-brand"><span>CT</span><b>COMPUTECHS</b></Link><nav>{visible.map((group) => <div key={group.label}><p className="admin-space-label">{group.label}</p>{group.items.map(([label, href, , Icon]) => <Link key={href} href={href} className={`admin-nav ${current?.[1] === href ? "active" : ""}`}><Icon size={18}/>{label}</Link>)}</div>)}</nav><div className="mt-auto">{user.role === "owner" ? <a className="admin-nav" href={wpAdminUrl} target="_blank" rel="noreferrer"><ExternalLink size={18}/>WordPress</a> : null}<button className="admin-user" onClick={logout}><span>{user.displayName.slice(0, 1).toUpperCase()}</span><i><b>{user.displayName}</b><small>{roleLabel(user.role)} · sign out</small></i></button></div></aside><main className="admin-main"><header className="admin-topbar"><div><p className="admin-kicker">COMPUTECHS CONTROL ROOM</p><h1>{current?.[0] || "Admin"}</h1></div><div className="admin-top-actions"><button className="admin-search" type="button" onClick={() => setCommandOpen(true)}><Search size={16}/><span>Quick search</span><kbd><Command size={11}/>K</kbd></button><button className="admin-notification" type="button" aria-label="Notifications"><Bell size={17}/><i/></button><div className="admin-live"><span/>Live</div></div></header>{children}</main>{commandOpen ? <div className="admin-command-backdrop" onMouseDown={() => setCommandOpen(false)}><section className="admin-command" role="dialog" aria-modal="true" aria-label="Quick search" onMouseDown={(event) => event.stopPropagation()}><div><Search size={18}/><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search workspaces"/></div><p>Quick navigation</p>{commands.map(([label, href, , Icon]) => <button key={href} onClick={() => { setCommandOpen(false); setQuery(""); router.push(href); }}><Icon size={17}/><span>{label}</span><kbd>Go</kbd></button>)}{!commands.length ? <small>No matching workspace.</small> : null}</section></div> : null}</div>;
}
