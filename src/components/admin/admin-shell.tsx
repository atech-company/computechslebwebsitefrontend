"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Activity,
  BarChart3,
  Bell,
  Boxes,
  Code2,
  Command,
  ExternalLink,
  FilePenLine,
  FolderTree,
  Home,
  Layers,
  Megaphone,
  Menu,
  PackageSearch,
  Palette,
  ReceiptText,
  Search,
  Settings,
  Share2,
  ShoppingBag,
  TicketPercent,
  UserCog,
  UsersRound,
  X,
} from "lucide-react";
import type { AdminUser } from "@/lib/admin/auth";
import { canAccess, roleLabel, type Workspace } from "@/lib/admin/permissions";

type NavItem = [string, string, Workspace, typeof Home];
type ResourceSearchResult = {
  kind: "order" | "product" | "customer";
  title: string;
  subtitle: string;
  href: string;
};

const groups: Array<{ label: string; items: NavItem[] }> = [
  {
    label: "",
    items: [
      ["Home", "/admin", "home", Home],
      ["Orders", "/admin/orders", "orders", ReceiptText],
      ["Products", "/admin/products", "products", PackageSearch],
      ["Customers", "/admin/customers", "customers", UsersRound],
      ["Analytics", "/admin/analytics", "analytics", BarChart3],
      ["Marketing", "/admin/marketing", "marketing", Megaphone],
      ["Discounts", "/admin/coupons", "discounts", TicketPercent],
    ],
  },
  {
    label: "Products",
    items: [
      ["Inventory", "/admin/inventory", "inventory", Boxes],
      ["Collections", "/admin/collections", "collections", Layers],
      ["Categories", "/admin/categories", "categories", FolderTree],
    ],
  },
  {
    label: "Sales channels",
    items: [
      ["Online store", "/admin/theme", "theme", Palette],
      ["Content", "/admin/pages", "content", FilePenLine],
      ["Channels", "/admin/channels", "channels", Share2],
    ],
  },
  {
    label: "Store management",
    items: [
      ["Staff", "/admin/staff", "staff", UserCog],
      ["Activity", "/admin/activity", "activity", Activity],
      ["Custom code", "/admin/code", "code", Code2],
    ],
  },
];

export function AdminShell({
  user,
  wpAdminUrl,
  children,
}: {
  user: AdminUser;
  wpAdminUrl: string;
  children: React.ReactNode;
}) {
  const path = usePathname();
  const router = useRouter();
  const [commandOpen, setCommandOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [resourceResults, setResourceResults] = useState<ResourceSearchResult[]>([]);
  const [searchPending, setSearchPending] = useState(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen(true);
      }
      if (event.key === "Escape") {
        setCommandOpen(false);
        setMobileNavOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  async function logout() {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  }

  async function search(value: string) {
    setQuery(value);
    const normalized = value.trim();
    if (normalized.length < 2) {
      setResourceResults([]);
      setSearchPending(false);
      return;
    }
    setSearchPending(true);
    const response = await fetch(`/api/admin/search?q=${encodeURIComponent(normalized)}`);
    const data = await response.json() as { results?: ResourceSearchResult[] };
    setResourceResults(response.ok ? data.results || [] : []);
    setSearchPending(false);
  }

  function navigate(href: string) {
    setCommandOpen(false);
    setQuery("");
    setResourceResults([]);
    router.push(href);
  }

  const visible = groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => canAccess(user.role, item[2])),
    }))
    .filter((group) => group.items.length);
  const flat = visible.flatMap((group) => group.items);
  const settingsVisible = canAccess(user.role, "settings");
  const settingsItem: NavItem = ["Settings", "/admin/settings", "settings", Settings];
  const allItems = settingsVisible ? [...flat, settingsItem] : flat;
  const commands = allItems.filter(([label]) =>
    label.toLowerCase().includes(query.toLowerCase()),
  );
  const current = allItems.find(([, href]) =>
    href === "/admin" ? path === href : path === href || path.startsWith(`${href}/`),
  );

  return (
    <div className="admin-app">
      <header className="admin-globalbar">
        <button
          className="admin-mobile-menu"
          type="button"
          aria-label="Open navigation"
          onClick={() => setMobileNavOpen(true)}
        >
          <Menu size={20} />
        </button>
        <Link href="/admin" className="admin-global-brand" aria-label="Computechs admin home">
          <span>CT</span>
          <b>Computechs</b>
        </Link>
        <button className="admin-global-search" type="button" onClick={() => setCommandOpen(true)}>
          <Search size={17} />
          <span>Search</span>
          <kbd><Command size={11} />K</kbd>
        </button>
        <div className="admin-global-actions">
          <a href="/en" target="_blank" rel="noreferrer" aria-label="View online store">
            <ShoppingBag size={18} />
          </a>
          {canAccess(user.role, "activity") ? (
            <Link href="/admin/activity" aria-label="Notifications"><Bell size={18} /></Link>
          ) : null}
          <button className="admin-global-user" type="button" onClick={() => void logout()} title="Sign out">
            <span>{user.displayName.slice(0, 1).toUpperCase()}</span>
            <b>{user.displayName}</b>
          </button>
        </div>
      </header>

      <div className="admin-workspace">
        {mobileNavOpen ? (
          <button className="admin-nav-backdrop" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />
        ) : null}
        <aside className={`admin-sidebar ${mobileNavOpen ? "is-open" : ""}`}>
          <div className="admin-mobile-sidebar-head">
            <b>Computechs</b>
            <button type="button" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)}><X size={19} /></button>
          </div>
          <nav aria-label="Admin navigation">
            {visible.map((group) => (
              <div key={group.label || "main"} className="admin-nav-group">
                {group.label ? <p className="admin-space-label">{group.label}</p> : null}
                {group.items.map(([label, href, , Icon]) => (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setMobileNavOpen(false)}
                    className={`admin-nav ${current?.[1] === href ? "active" : ""}`}
                  >
                    <Icon size={18} />
                    <span>{label}</span>
                  </Link>
                ))}
              </div>
            ))}
          </nav>
          <div className="admin-sidebar-footer">
            {user.role === "owner" ? (
              <a className="admin-nav" href={wpAdminUrl} target="_blank" rel="noreferrer">
                <ExternalLink size={18} /><span>WordPress</span>
              </a>
            ) : null}
            {settingsVisible ? (
              <Link href="/admin/settings" onClick={() => setMobileNavOpen(false)} className={`admin-nav ${current?.[1] === "/admin/settings" ? "active" : ""}`}>
                <Settings size={18} /><span>Settings</span>
              </Link>
            ) : null}
            <div className="admin-sidebar-user">
              <span>{user.displayName.slice(0, 1).toUpperCase()}</span>
              <i><b>{user.displayName}</b><small>{roleLabel(user.role)}</small></i>
            </div>
          </div>
        </aside>

        <main className="admin-main">
          <header className="admin-topbar">
            <div>
              <p className="admin-breadcrumb">Computechs / {current?.[0] || "Admin"}</p>
              <h1>{current?.[0] || "Admin"}</h1>
            </div>
            <div className="admin-top-actions">
              <div className="admin-live"><span />Store live</div>
            </div>
          </header>
          {children}
        </main>
      </div>

      {commandOpen ? (
        <div className="admin-command-backdrop" onMouseDown={() => setCommandOpen(false)}>
          <section
            className="admin-command"
            role="dialog"
            aria-modal="true"
            aria-label="Search admin"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div><Search size={18} /><input autoFocus value={query} onChange={(event) => void search(event.target.value)} placeholder="Search orders, products, customers, and pages" /></div>
            <p>Quick navigation</p>
            {commands.map(([label, href, , Icon]) => (
              <button key={href} onClick={() => navigate(href)}>
                <Icon size={17} /><span>{label}</span><kbd>Go</kbd>
              </button>
            ))}
            {query.trim().length >= 2 ? <p>Store results</p> : null}
            {resourceResults.map((result) => (
              <button key={`${result.kind}:${result.href}`} onClick={() => navigate(result.href)}>
                {result.kind === "order" ? <ReceiptText size={17} /> : result.kind === "product" ? <PackageSearch size={17} /> : <UsersRound size={17} />}
                <span><b>{result.title}</b><small>{result.subtitle}</small></span>
                <kbd>{result.kind}</kbd>
              </button>
            ))}
            {searchPending ? <small>Searching store data…</small> : null}
            {!searchPending && query.trim().length >= 2 && !commands.length && !resourceResults.length ? <small>No matching admin page or store record.</small> : null}
          </section>
        </div>
      ) : null}
    </div>
  );
}
