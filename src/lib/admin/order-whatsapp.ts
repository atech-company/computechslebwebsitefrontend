import type { AdminOrder } from "@/lib/admin/commerce";

export type OrderMessageLanguage = "en" | "ar";

export function normalizeWhatsAppPhone(input: string, country?: string): string | null {
  const raw = input.trim().replace(/[٠-٩]/g, digit => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
  if (!/^\+?[\d\s().-]+$/.test(raw)) return null;
  let digits = raw.replace(/\D/g, "");
  if (raw.startsWith("+")) {
    // An explicitly international number must not start with a zero.
  } else if (digits.startsWith("00")) {
    digits = digits.slice(2);
  } else if (country?.toUpperCase() === "LB") {
    if (/^961\d{7,8}$/.test(digits)) {
      // Already includes the Lebanese country code.
    } else if (/^0[1-9]\d{6}$/.test(digits)) {
      digits = "961" + digits.slice(1);
    } else if (/^[1-9]\d{6,7}$/.test(digits)) {
      digits = "961" + digits;
    } else return null;
  } else return null;
  return /^[1-9]\d{6,14}$/.test(digits) ? digits : null;
}

const statusNames: Record<string, [string, string]> = {
  pending: ["Pending payment", "بانتظار الدفع"],
  processing: ["Processing", "قيد التجهيز"],
  "on-hold": ["On hold", "قيد الانتظار"],
  completed: ["Completed", "مكتمل"],
  cancelled: ["Cancelled", "ملغى"],
  refunded: ["Refunded", "تم رد المبلغ"],
  failed: ["Failed", "فشل الطلب"],
};

export function formatOrderMessage(order: AdminOrder, language: OrderMessageLanguage): string {
  const ar = language === "ar";
  const name = [order.billing.first_name, order.billing.last_name].filter(Boolean).join(" ").trim();
  const status = statusNames[order.status]?.[ar ? 1 : 0] || order.status;
  const items = order.line_items.map(item => {
    const amount = item.total != null && item.total !== "" ? " — " + order.currency + " " + item.total : "";
    return "• " + item.quantity + " × " + item.name + amount;
  });
  return [
    (ar ? "مرحباً" : "Hello") + (name ? " " + name : "") + "!",
    ar ? "معك فريق Computechs Lebanon. إليك تفاصيل طلبك:" : "This is Computechs Lebanon. Here are your order details:",
    "",
    (ar ? "رقم الطلب: #" : "Order: #") + order.number,
    (ar ? "الحالة: " : "Status: ") + status,
    "",
    ...items,
    "",
    (ar ? "الإجمالي: " : "Order total: ") + order.currency + " " + order.total,
    order.payment_method_title ? (ar ? "طريقة الدفع: " : "Payment method: ") + order.payment_method_title : "",
    "",
    ar ? "لأي استفسار، يمكنك الرد على هذه الرسالة. شكراً لاختيارك Computechs!" : "Please reply if you have any questions. Thank you for choosing Computechs!",
    "https://computechsleb.com",
  ].filter((line, index, all) => line !== "" || (index > 0 && all[index - 1] !== "")).join("\n");
}

export function orderWhatsAppUrl(phone: string, message: string): string {
  if (!/^[1-9]\d{6,14}$/.test(phone)) throw new Error("Use a verified international number.");
  return "https://wa.me/" + phone + "?text=" + encodeURIComponent(message);
}
