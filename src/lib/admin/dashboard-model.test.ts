import { describe, expect, it } from "vitest";
import { summarizeOrders, summarizeInventory } from "./dashboard-model";
describe("dashboard aggregates",()=>{
  it("keeps currencies separate, groups statuses and uses only country codes",()=>{
    const result=summarizeOrders([
      {status:"processing",total:"20",currency:"USD",date_created_gmt:"2026-12-23T10:00:00",shipping:{country:"LB"},billing:{country:"US"}},
      {status:"completed",total:"10",currency:"EUR",date_created_gmt:"2026-12-22T22:30:00",billing:{country:"FR"}},
      {status:"cancelled",total:"999",currency:"USD",billing:{country:""}},
      {status:"custom",total:"100",currency:"USD",billing:{country:"invalid"}},
    ],new Date("2026-12-23T12:00:00Z"));
    expect(result.count).toBe(4);
    expect(result.currencyTotals).toEqual([{currency:"EUR",total:10},{currency:"USD",total:20}]);
    expect(result.countries).toEqual([{code:"FR",count:1},{code:"LB",count:1}]);
    expect(result.unknownCountry).toBe(2);
    expect(result.days.at(-1)).toEqual({date:"2026-12-23",count:2});
    expect(result.statuses.find(x=>x.label==="Other")?.count).toBe(1);
  });
  it("distinguishes unavailable catalog total and sampled inventory",()=>{
    expect(summarizeInventory([{stock_status:"instock",manage_stock:true,stock_quantity:2},{stock_status:"outofstock",manage_stock:true,stock_quantity:0},{stock_status:"onbackorder",manage_stock:false,stock_quantity:null}],null)).toEqual({sampleCount:3,total:null,inStock:1,outOfStock:1,backorder:1,lowStock:2});
  });
});
