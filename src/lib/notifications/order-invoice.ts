import "server-only";

import { normalizePhone } from "@/lib/auth/phone";
import { getServerEnv } from "@/lib/env";
import { sendTransactionalSms } from "@/lib/notifications/twilio";
import { restFetch } from "@/lib/woocommerce/server-rest";

const CUSTOMER_SENT_META = "_computechs_customer_invoice_sms_sent";
const ADMIN_SENT_META = "_computechs_admin_invoice_sms_sent";
const MAX_MESSAGE_LENGTH = 1_400;

export type WooOrderNotification = {
  id: number;
  number?: string;
  status?: string;
  currency?: string;
  total?: string;
  date_created?: string;
  payment_method_title?: string;
  customer_note?: string;
  billing?: {
    first_name?: string;
    last_name?: string;
    phone?: string;
    email?: string;
    city?: string;
    address_1?: string;
    address_2?: string;
  };
  shipping?: {
    city?: string;
    address_1?: string;
    address_2?: string;
  };
  line_items?: Array<{
    name?: string;
    quantity?: number;
    total?: string;
  }>;
  meta_data?: Array<{
    key?: string;
    value?: unknown;
  }>;
};

export type OrderNotificationResult = {
  customer: "sent" | "already_sent" | "skipped_no_phone" | "skipped_invalid_phone";
  admin: "sent" | "already_sent";
};

function clean(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function orderNumber(order: WooOrderNotification): string {
  return clean(order.number) || String(order.id);
}

function customerName(order: WooOrderNotification): string {
  return [clean(order.billing?.first_name), clean(order.billing?.last_name)]
    .filter(Boolean)
    .join(" ");
}

function itemLines(order: WooOrderNotification): string[] {
  const items = order.line_items ?? [];
  const visible = items.slice(0, 8).map((item) => {
    const quantity = Number.isFinite(item.quantity) ? item.quantity : 1;
    const total = clean(item.total);
    return `- ${quantity}x ${clean(item.name) || "Item"}${
      total ? ` — ${total} ${clean(order.currency)}` : ""
    }`;
  });

  if (items.length > visible.length) {
    visible.push(`- +${items.length - visible.length} more item(s)`);
  }
  return visible;
}

function fitMessage(lines: string[]): string {
  const message = lines.filter(Boolean).join("\n");
  if (message.length <= MAX_MESSAGE_LENGTH) return message;
  return `${message.slice(0, MAX_MESSAGE_LENGTH - 1).trimEnd()}…`;
}

export function formatCustomerInvoiceSms(order: WooOrderNotification): string {
  const name = customerName(order);
  const currency = clean(order.currency) || "USD";
  const total = clean(order.total) || "0";

  return fitMessage([
    "COMPUTECHS INVOICE",
    `Order #${orderNumber(order)}`,
    name ? `Customer: ${name}` : "",
    "Items:",
    ...itemLines(order),
    `TOTAL: ${total} ${currency}`,
    clean(order.payment_method_title)
      ? `Payment: ${clean(order.payment_method_title)}`
      : "",
    clean(order.status) ? `Status: ${clean(order.status)}` : "",
    "Thank you for your order.",
    "Computechs: +961 76 349 746",
  ]);
}

export function formatAdminOrderSms(
  order: WooOrderNotification,
  normalizedCustomerPhone?: string,
): string {
  const currency = clean(order.currency) || "USD";
  const total = clean(order.total) || "0";
  const location =
    clean(order.shipping?.address_2) ||
    clean(order.billing?.address_2) ||
    clean(order.customer_note);
  const city =
    clean(order.shipping?.city) ||
    clean(order.billing?.city) ||
    clean(order.billing?.address_1);

  return fitMessage([
    `NEW COMPUTECHS ORDER #${orderNumber(order)}`,
    customerName(order) ? `Customer: ${customerName(order)}` : "",
    `Phone: ${normalizedCustomerPhone || clean(order.billing?.phone) || "Missing"}`,
    city ? `City: ${city}` : "",
    "Items:",
    ...itemLines(order),
    `TOTAL: ${total} ${currency}`,
    clean(order.payment_method_title)
      ? `Payment: ${clean(order.payment_method_title)}`
      : "",
    clean(order.status) ? `Status: ${clean(order.status)}` : "",
    location ? `Location: ${location}` : "",
  ]);
}

function hasSentMarker(order: WooOrderNotification, key: string): boolean {
  return Boolean(
    order.meta_data?.some(
      (entry) => entry.key === key && clean(entry.value).length > 0,
    ),
  );
}

async function markSent(orderId: number, key: string): Promise<void> {
  await restFetch(`/orders/${orderId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      meta_data: [{ key, value: new Date().toISOString() }],
    }),
  });
}

export async function sendOrderInvoiceNotifications(
  webhookOrder: WooOrderNotification,
): Promise<OrderNotificationResult> {
  const order = await restFetch<WooOrderNotification>(
    `/orders/${webhookOrder.id}`,
  );
  let normalizedCustomerPhone: string | undefined;
  let customer: OrderNotificationResult["customer"];

  if (hasSentMarker(order, CUSTOMER_SENT_META)) {
    customer = "already_sent";
  } else if (!clean(order.billing?.phone)) {
    customer = "skipped_no_phone";
  } else {
    try {
      normalizedCustomerPhone = normalizePhone(clean(order.billing?.phone));
      await sendTransactionalSms(
        normalizedCustomerPhone,
        formatCustomerInvoiceSms(order),
      );
      await markSent(order.id, CUSTOMER_SENT_META);
      customer = "sent";
    } catch (error) {
      if (
        error instanceof Error &&
        "code" in error &&
        error.code === "invalid_phone"
      ) {
        customer = "skipped_invalid_phone";
      } else {
        throw error;
      }
    }
  }

  let admin: OrderNotificationResult["admin"];
  if (hasSentMarker(order, ADMIN_SENT_META)) {
    admin = "already_sent";
  } else {
    const adminPhone = normalizePhone(
      getServerEnv().ORDER_NOTIFICATION_ADMIN_PHONE,
    );
    await sendTransactionalSms(
      adminPhone,
      formatAdminOrderSms(order, normalizedCustomerPhone),
    );
    await markSent(order.id, ADMIN_SENT_META);
    admin = "sent";
  }

  return { customer, admin };
}
