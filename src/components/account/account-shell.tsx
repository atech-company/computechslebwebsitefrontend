"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { AuthUser } from "@/lib/auth/session";
import { LogoutButton } from "@/components/account/logout-button";

const NAV = [
  { href: "/account" as const, key: "overview" as const },
  { href: "/account/orders" as const, key: "orders" as const },
  { href: "/account/addresses" as const, key: "addresses" as const },
  { href: "/account/settings" as const, key: "settings" as const },
  { href: "/wishlist" as const, key: "wishlist" as const },
];

export function AccountShell({
  title,
  user,
  children,
}: {
  title: string;
  user?: AuthUser | null;
  children: React.ReactNode;
}) {
  const t = useTranslations("account");
  const pathname = usePathname();
  const nav = user
    ? NAV
    : [
        { href: "/account" as const, key: "overview" as const },
        { href: "/wishlist" as const, key: "wishlist" as const },
        { href: "/account/login" as const, key: "login" as const },
        { href: "/account/register" as const, key: "register" as const },
      ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold tracking-[-0.01em] text-[#0071e3] dark:text-[#2997ff]">
            Computechs
          </p>
          <h1 className="mt-2 text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">
            {title}
          </h1>
          {user ? (
            <p className="mt-3 max-w-2xl text-sm text-muted">
              {t("signedInAs", {
                name:
                  [user.firstName, user.lastName].filter(Boolean).join(" ") ||
                  user.email,
              })}
            </p>
          ) : null}
        </div>
        {user ? <LogoutButton /> : null}
      </div>

      <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
        <nav className="flex flex-row gap-1 overflow-x-auto lg:flex-col">
          {nav.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/account" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-medium transition",
                  active
                    ? "bg-[#1d1d1f] text-white shadow-sm dark:bg-[#f5f5f7] dark:text-[#1d1d1f]"
                    : "text-[#6e6e73] hover:bg-black/[0.055] hover:text-[#1d1d1f] dark:text-[#a1a1a6] dark:hover:bg-white/10 dark:hover:text-white",
                )}
              >
                {t(item.key)}
              </Link>
            );
          })}
        </nav>
        <div className="apple-card min-w-0 rounded-[28px] p-6 sm:p-8">
          {children}
        </div>
      </div>
    </div>
  );
}
