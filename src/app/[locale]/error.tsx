"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";
import { useEffect } from "react";

export default function StorefrontError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="site-container grid min-h-[55vh] place-items-center py-12">
      <section className="max-w-lg rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-red-50 text-danger dark:bg-red-950/40">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-2xl font-semibold">We couldn&apos;t load this page</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          The catalog connection may be temporarily unavailable. Your cart and account data are safe.
        </p>
        <button
          type="button"
          onClick={retry}
          className="mx-auto mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-white hover:bg-accent-hover"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Try again
        </button>
      </section>
    </div>
  );
}
