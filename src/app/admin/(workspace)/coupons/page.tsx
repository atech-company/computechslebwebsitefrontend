import { AccessDenied, allowWorkspace } from "@/components/admin/access";
import { CouponWorkspace } from "@/components/admin/coupon-workspace";
import { getAdminCoupons } from "@/lib/admin/commerce";

export default async function CouponsPage() {
  const gate = await allowWorkspace("discounts");
  if (!gate.allowed) return <AccessDenied workspace="Discounts" />;
  return <CouponWorkspace initial={await getAdminCoupons()} />;
}
