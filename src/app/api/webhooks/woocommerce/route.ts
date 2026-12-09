import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";
import {
  sendOrderInvoiceNotifications,
  type WooOrderNotification,
} from "@/lib/notifications/order-invoice";
import { verifyWooWebhookSignature } from "@/lib/woocommerce/webhook";

function isOrderPayload(value: unknown): value is WooOrderNotification {
  if (!value || typeof value !== "object") return false;
  const order = value as Partial<WooOrderNotification>;
  return (
    typeof order.id === "number" &&
    Boolean(order.billing) &&
    Array.isArray(order.line_items)
  );
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  const secret = getServerEnv().WC_WEBHOOK_SECRET.trim();
  if (secret) {
    const customSecret = request.headers.get("x-computechs-webhook-secret");
    const signature = request.headers.get("x-wc-webhook-signature");
    const authorized =
      customSecret === secret ||
      verifyWooWebhookSignature(rawBody, signature, secret);
    if (!authorized) {
      return NextResponse.json({ message: "Invalid webhook secret" }, { status: 401 });
    }
  }

  let payload: unknown = null;
  if (rawBody) {
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ message: "Invalid webhook body" }, { status: 400 });
    }
  }

  const topic = request.headers.get("x-wc-webhook-topic")?.toLowerCase();
  const resource = request.headers.get("x-wc-webhook-resource")?.toLowerCase();
  const event = request.headers.get("x-wc-webhook-event")?.toLowerCase();
  const isOrderCreated =
    topic === "order.created" ||
    (resource === "order" && event === "created") ||
    (!topic && !resource && !event && isOrderPayload(payload));

  let notifications = null;
  if (isOrderCreated) {
    if (!secret) {
      return NextResponse.json(
        { message: "WC_WEBHOOK_SECRET is required for order notifications" },
        { status: 503 },
      );
    }
    if (!isOrderPayload(payload)) {
      return NextResponse.json(
        { message: "Invalid WooCommerce order payload" },
        { status: 400 },
      );
    }

    try {
      notifications = await sendOrderInvoiceNotifications(payload);
    } catch (error) {
      console.error("WooCommerce order notification failed", error);
      return NextResponse.json(
        { message: "Order notification delivery failed" },
        { status: 502 },
      );
    }
  }

  revalidateTag("products", "max");
  revalidateTag("categories", "max");
  revalidateTag("brands", "max");
  revalidateTag("collection-data", "max");

  return NextResponse.json({
    revalidated: true,
    notifications,
    now: Date.now(),
  });
}
