import type { ReactNode } from "react";

// App Router remounts this route template while preserving the shared store shell.
// The CSS animation never gates rendering, fetching, or navigation.
export default function StorefrontTemplate({ children }: { children: ReactNode }) {
  return <div className="store-route-enter" data-testid="storefront-route">{children}</div>;
}
