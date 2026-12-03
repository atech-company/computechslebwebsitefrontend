"use client";

import { useEffect } from "react";

export function ProductPageScrollReset({ productSlug }: { productSlug: string }) {
  useEffect(() => {
    const root = document.documentElement;
    const previousScrollBehavior = root.style.scrollBehavior;

    // Next.js 16 preserves the scroll position when the next page is already
    // visible. Product details should always begin at the page header instead.
    root.style.scrollBehavior = "auto";
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });

    const frame = window.requestAnimationFrame(() => {
      root.style.scrollBehavior = previousScrollBehavior;
    });

    return () => {
      window.cancelAnimationFrame(frame);
      root.style.scrollBehavior = previousScrollBehavior;
    };
  }, [productSlug]);

  return null;
}
