export type DashboardOrder = {
  status: string; date_created_gmt?: string; total: string; currency: string;
  billing?: { country?: string }; shipping?: { country?: string };
};
export type DashboardProduct = { stock_status: string; manage_stock: boolean; stock_quantity: number | null };
export type DashboardSnapshot = {
  updatedAt: string;
  orders: null | { count: number; currencyTotals: Array<{ currency: string; total: number }>; statuses: Array<{ label: string; count: number }>; days: Array<{ date: string; count: number }>; countries: Array<{ code: string; count: number }>; unknownCountry: number };
  inventory: null | { sampleCount: number; inStock: number; outOfStock: number; backorder: number; lowStock: number; total: number | null };
};
const statuses = [["completed","Completed"],["processing","Processing"],["pending","Pending"],["on-hold","On hold"],["cancelled","Cancelled"],["refunded","Refunded"],["failed","Failed"]] as const;
function day(date: Date) { return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Beirut", year: "numeric", month: "2-digit", day: "2-digit" }).format(date); }
export function summarizeOrders(orders: DashboardOrder[], now = new Date()): NonNullable<DashboardSnapshot["orders"]> {
  const days = Array.from({ length: 7 }, (_, i) => ({ date: day(new Date(now.getTime() - (6-i)*86400000)), count: 0 }));
  const countries = new Map<string, number>(), money = new Map<string, number>();
  let unknownCountry = 0;
  for (const order of orders) {
    const code = (order.shipping?.country || order.billing?.country || "").trim().toUpperCase();
    if (/^[A-Z]{2}$/.test(code)) countries.set(code,(countries.get(code) || 0)+1); else unknownCountry++;
    if (["completed","processing"].includes(order.status) && /^[A-Z]{3}$/.test(order.currency) && Number.isFinite(Number(order.total))) money.set(order.currency,(money.get(order.currency) || 0)+Number(order.total));
    if (order.date_created_gmt) {
      const raw = order.date_created_gmt;
      const date = new Date(/[zZ]$|[+-]\d{2}:\d{2}$/.test(raw) ? raw : raw+"Z");
      if (Number.isFinite(date.getTime())) { const bucket = days.find(x=>x.date===day(date)); if(bucket) bucket.count++; }
    }
  }
  const counts: Array<{label:string;count:number}> = statuses.map(([status,label]) => ({label,count:orders.filter(o=>o.status===status).length}));
  const other = orders.length - counts.reduce((n,x)=>n+x.count,0);
  if(other) counts.push({label:"Other",count:other});
  return { count:orders.length, currencyTotals:[...money].map(([currency,total])=>({currency,total})).sort((a,b)=>a.currency.localeCompare(b.currency)), statuses:counts, days, countries:[...countries].map(([code,count])=>({code,count})).sort((a,b)=>b.count-a.count||a.code.localeCompare(b.code)), unknownCountry };
}
export function summarizeInventory(products: DashboardProduct[], total: number | null): NonNullable<DashboardSnapshot["inventory"]> {
  return {sampleCount:products.length,total,inStock:products.filter(x=>x.stock_status==="instock").length,outOfStock:products.filter(x=>x.stock_status==="outofstock").length,backorder:products.filter(x=>x.stock_status==="onbackorder").length,lowStock:products.filter(x=>x.manage_stock && x.stock_quantity!==null && x.stock_quantity<=3).length};
}
