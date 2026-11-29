import { restFetch } from "@/lib/woocommerce/server-rest";

export type CustomerOrder = {
  id: number;
  number: string;
  status: string;
  date_created: string;
  total: string;
  currency: string;
  line_items?: Array<{
    id: number;
    name: string;
    quantity: number;
    total: string;
  }>;
};

export function getCustomerOrders(customerId: number) {
  return restFetch<CustomerOrder[]>(
    `/orders?customer=${customerId}&per_page=20&orderby=date&order=desc`,
  );
}

export async function assignOrderToCustomer(orderId: number, customerId: number) {
  await restFetch(`/orders/${orderId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ customer_id: customerId }),
  });
}
