import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/woocommerce/server-rest", () => ({ restFetch: vi.fn() }));
vi.mock("@/lib/notifications/twilio", () => ({
  sendTransactionalSms: vi.fn(),
}));

let formatAdminOrderSms: typeof import("@/lib/notifications/order-invoice").formatAdminOrderSms;
let formatCustomerInvoiceSms: typeof import("@/lib/notifications/order-invoice").formatCustomerInvoiceSms;
let sendOrderInvoiceNotifications: typeof import("@/lib/notifications/order-invoice").sendOrderInvoiceNotifications;
let restFetch: typeof import("@/lib/woocommerce/server-rest").restFetch;
let sendTransactionalSms: typeof import("@/lib/notifications/twilio").sendTransactionalSms;

beforeAll(async () => {
  const invoice = await import("@/lib/notifications/order-invoice");
  formatAdminOrderSms = invoice.formatAdminOrderSms;
  formatCustomerInvoiceSms = invoice.formatCustomerInvoiceSms;
  sendOrderInvoiceNotifications = invoice.sendOrderInvoiceNotifications;
  ({ restFetch } = await import("@/lib/woocommerce/server-rest"));
  ({ sendTransactionalSms } = await import("@/lib/notifications/twilio"));
});

beforeEach(() => {
  vi.clearAllMocks();
});

const order = {
  id: 321,
  number: "321",
  status: "processing",
  currency: "USD",
  total: "1299.00",
  payment_method_title: "Cash on delivery",
  customer_note: "Google Maps pin: https://maps.example/test",
  billing: {
    first_name: "Rami",
    last_name: "Haddad",
    phone: "76 111 222",
    city: "Beirut",
  },
  line_items: [
    { name: "Creator Laptop", quantity: 1, total: "1249.00" },
    { name: "Wireless Mouse", quantity: 1, total: "50.00" },
  ],
};

describe("order invoice messages", () => {
  it("builds a customer invoice with order items and total", () => {
    const message = formatCustomerInvoiceSms(order);

    expect(message).toContain("COMPUTECHS INVOICE");
    expect(message).toContain("Order #321");
    expect(message).toContain("1x Creator Laptop — 1249.00 USD");
    expect(message).toContain("TOTAL: 1299.00 USD");
    expect(message).toContain("+961 76 349 746");
  });

  it("builds the admin copy with customer and delivery details", () => {
    const message = formatAdminOrderSms(order, "+96176111222");

    expect(message).toContain("NEW COMPUTECHS ORDER #321");
    expect(message).toContain("Customer: Rami Haddad");
    expect(message).toContain("Phone: +96176111222");
    expect(message).toContain("City: Beirut");
    expect(message).toContain("https://maps.example/test");
  });

  it("sends the invoice to the customer and a copy to the store", async () => {
    vi.mocked(restFetch)
      .mockResolvedValueOnce({ ...order, meta_data: [] })
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({});

    await expect(sendOrderInvoiceNotifications(order)).resolves.toEqual({
      customer: "sent",
      admin: "sent",
    });

    expect(sendTransactionalSms).toHaveBeenCalledTimes(2);
    expect(sendTransactionalSms).toHaveBeenNthCalledWith(
      1,
      "+96176111222",
      expect.stringContaining("COMPUTECHS INVOICE"),
    );
    expect(sendTransactionalSms).toHaveBeenNthCalledWith(
      2,
      "+96176349746",
      expect.stringContaining("NEW COMPUTECHS ORDER #321"),
    );
    expect(restFetch).toHaveBeenCalledWith(
      "/orders/321",
      expect.objectContaining({ method: "PUT" }),
    );
  });

  it("does not resend messages that are already marked on the order", async () => {
    vi.mocked(restFetch).mockResolvedValueOnce({
      ...order,
      meta_data: [
        { key: "_computechs_customer_invoice_sms_sent", value: "sent" },
        { key: "_computechs_admin_invoice_sms_sent", value: "sent" },
      ],
    });

    await expect(sendOrderInvoiceNotifications(order)).resolves.toEqual({
      customer: "already_sent",
      admin: "already_sent",
    });
    expect(sendTransactionalSms).not.toHaveBeenCalled();
  });
});
