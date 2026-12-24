import { describe, expect, it } from "vitest";
import { buildOrderInvoice, formatInvoiceAmount } from "./order-invoice";
import type { AdminOrder } from "./commerce";

const order: AdminOrder = {
  id:1,number:"1001",status:"processing",date_created:"2026-12-24T12:00:00",total:"658.00",currency:"USD",
  billing:{first_name:"Example",last_name:"Customer",email:"private@example.com",phone:"+96100000000"},
  shipping_total:"0",discount_total:"26",total_tax:"0",fee_lines:[],refunds:[],payment_method_title:"Cash on delivery",
  line_items:[
    {name:"Printer",quantity:1,subtotal:"650",total:"630"},
    {name:"Gold filament",quantity:1,subtotal:"16",total:"13"},
    {name:"Blue filament",quantity:1,subtotal:"18",total:"15"},
  ]
};
describe("order invoice",()=>{
  it("uses the screenshot example arithmetic and the recorded order total",()=>{
    const invoice=buildOrderInvoice(order);
    expect(invoice.total).toBe(658);
    expect(invoice.lines.map(x=>x.discount)).toEqual([20,3,3]);
    expect(invoice.amounts[0].value).toBe(684);
    expect(invoice.amounts[1].value).toBe(-26);
    expect(invoice.warnings).toEqual([]);
    expect(formatInvoiceAmount(invoice.total,"USD")).toBe("$658.00");
    expect(JSON.stringify(invoice)).not.toContain("private@example.com");
    expect(invoice.reference).toBe("");
  });
  it("keeps line totals independent of quantity and includes recorded tax, shipping and fees",()=>{
    const invoice=buildOrderInvoice({...order,total:"118",discount_total:"10",shipping_total:"5",total_tax:"20",fee_lines:[{name:"Fee",total:"3"}],line_items:[{name:"Item",quantity:2,subtotal:"100",total:"90"}]},"INV-TEST");
    expect(invoice.lines[0]).toMatchObject({quantity:2,original:100,discount:10,total:90});
    expect(invoice.warnings).toEqual([]);
    expect(invoice.reference).toBe("INV-TEST");
  });
  it("does not invent missing original prices or silently change totals",()=>{
    const invoice=buildOrderInvoice({...order,total:"660",line_items:[{name:"Item",quantity:1,total:"630"}]});
    expect(invoice.lines[0].discount).toBeNull();
    expect(invoice.amounts[0].value).toBeNull();
    expect(invoice.total).toBe(660);
    expect(invoice.warnings.length).toBeGreaterThan(0);
    expect(formatInvoiceAmount(null,"USD")).toBe("—");
  });
  it("warns about refunds and rejects invalid totals",()=>{
    expect(buildOrderInvoice({...order,status:"refunded",refunds:[{total:"-20"}]}).warnings.join(" ")).toContain("refunds");
    expect(()=>buildOrderInvoice({...order,total:"invalid"})).toThrow();
  });
});
