"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Bell, Boxes, Command, FilePenLine, LayoutDashboard, PackageSearch, ReceiptText, Search, Settings, TicketPercent, UsersRound } from "lucide-react";
import type { AdminUser } from "@/lib/admin/auth";

const nav = [
  ["Overview", "/admin", LayoutDashboard], ["Orders", "/admin/orders", ReceiptText], ["Products", "/admin/products", PackageSearch], ["Inventory", "/admin/inventory", Boxes], ["Customers", "/admin/customers", UsersRound], ["Coupons", "/admin/coupons", TicketPercent], ["Pages", "/admin/pages", FilePenLine],
] as const;

export function AdminShell({ user, children }: { user: AdminUser; children: React.ReactNode }) {
  const path = usePathname(); const router = useRouter(); const [commandOpen, setCommandOpen] = useState(false); const [query, setQuery] = useState("");
  useEffect(() => { const onKey = (event: KeyboardEvent) => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setCommandOpen(true); } if (event.key === "Escape") setCommandOpen(false); }; window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey); }, []);
  async function logout() { await fetch("/api/admin/auth/logout", { method: "POST" }); router.replace("/admin/login"); router.refresh(); }
  const visibleNav = nav.filter(([label]) => label !== "Pages" || user.role !== "manager"); const commands = visibleNav.filter(([label]) => label.toLowerCase().includes(query.toLowerCase()));
  return <div className="admin-app"><aside className="admin-sidebar"><Link href="/admin" className="admin-brand"><span>CT</span><b>COMPUTECHS</b></Link><p className="admin-space-label">OPERATIONS</p><nav>{visibleNav.map(([label, href, Icon]) => <Link key={href} href={href} className={`admin-nav ${path === href ? "active" : ""}`}><Icon size={18}/>{label}</Link>)}</nav><div className="mt-auto"><Link href="/admin/settings" className="admin-nav"><Settings size={18}/>Settings</Link><button className="admin-user" onClick={logout}><span>{user.displayName.slice(0, 1).toUpperCase()}</span><i><b>{user.displayName}</b><small>{user.role} · sign out</small></i></button></div></aside><main className="admin-main"><header className="admin-topbar"><div><p className="admin-kicker">COMPUTECHS CONTROL ROOM</p><h1>{nav.find(([, href]) => href === path)?.[0] || "Settings"}</h1></div><div className="admin-top-actions"><button className="admin-search" type="button" onClick={() => setCommandOpen(true)}><Search size={16}/><span>Quick search</span><kbd><Command size={11}/>K</kbd></button><button className="admin-notification" type="button" aria-label="Notifications"><Bell size={17}/><i/></button><div className="admin-live"><span/>Live</div></div></header>{children}</main>{commandOpen ? <div className="admin-command-backdrop" onMouseDown={() => setCommandOpen(false)}><section className="admin-command" role="dialog" aria-modal="true" aria-label="Quick search" onMouseDown={(event) => event.stopPropagation()}><div><Search size={18}/><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search pages, orders, products…"/></div><p>Quick navigation</p>{commands.map(([label, href, Icon]) => <button key={href} onClick={() => { setCommandOpen(false); setQuery(""); router.push(href); }}><Icon size={17}/><span>{label}</span><kbd>Go</kbd></button>)}{!commands.length ? <small>No matching control.</small> : null}</section></div> : null}</div>;
}
