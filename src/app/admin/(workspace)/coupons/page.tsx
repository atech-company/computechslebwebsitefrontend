import { CouponWorkspace } from "@/components/admin/coupon-workspace";
import { getAdminCoupons } from "@/lib/admin/commerce";
export default async function CouponsPage() { return <CouponWorkspace initial={await getAdminCoupons()} />; }
