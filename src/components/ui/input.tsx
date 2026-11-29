import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => (
  <input
    type={type}
    className={cn(
      "flex h-12 w-full rounded-2xl border border-[#d2d2d7] bg-white px-4 py-2 text-sm text-[#1d1d1f] shadow-[inset_0_1px_1px_rgba(0,0,0,0.02)] transition-[border-color,box-shadow,background-color] placeholder:text-[#86868b] focus-visible:border-[#0071e3] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0071e3]/15 disabled:cursor-not-allowed disabled:bg-[#f5f5f7] disabled:text-[#86868b] dark:border-[#48484a] dark:bg-[#1c1c1e] dark:text-[#f5f5f7] dark:disabled:bg-[#161617]",
      className,
    )}
    ref={ref}
    {...props}
  />
));
Input.displayName = "Input";
