import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold tracking-[-0.01em] transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-[#0071e3] text-white",
        secondary: "border-transparent bg-[#e8e8ed] text-[#424245] dark:bg-[#2c2c2e] dark:text-[#d2d2d7]",
        sale: "border-transparent bg-[#0071e3] text-white",
        outline: "border-[#d2d2d7] text-[#424245] dark:border-[#48484a] dark:text-[#d2d2d7]",
        stock: "border-transparent bg-[#e7f7ed] text-[#1b6b38] dark:bg-[#12351f] dark:text-[#7ee2a2]",
        preorder: "border-transparent bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export function Badge({
  className,
  variant,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof badgeVariants>) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}
