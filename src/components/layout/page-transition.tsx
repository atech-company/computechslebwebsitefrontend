"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const previousPathname = useRef(pathname);
  const [isTransitioning, setIsTransitioning] = useState(false);

  useEffect(() => {
    if (previousPathname.current === pathname) return;

    previousPathname.current = pathname;
    setIsTransitioning(true);

    const timeout = window.setTimeout(() => setIsTransitioning(false), 1060);
    return () => window.clearTimeout(timeout);
  }, [pathname]);

  return (
    <div
      className={
        isTransitioning
          ? "page-transition-shell page-transition-active"
          : "page-transition-shell"
      }
    >
      {children}
    </div>
  );
}
