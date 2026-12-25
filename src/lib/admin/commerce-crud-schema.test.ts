import { describe,expect,it } from "vitest";
import { customerFields,orderCreate,orderEdit,statusEdit,parseListQuery,mayTrashOrder,canManageCommerce } from "./commerce-crud-schema";
describe("commerce CRUD safeguards",()=>{
  const customer={first_name:"Test",last_name:"Customer",email:"test@example.com",billing:{country:"LB"},shipping:{}};
  it("rejects account role, password and arbitrary metadata changes",()=>{
    expect(customerFields.safeParse(customer).success).toBe(true);
    expect(customerFields.safeParse({...customer,role:"administrator"}).success).toBe(false);
    expect(customerFields.safeParse({...customer,password:"test"}).success).toBe(false);
  });
  it("validates new unpaid orders and blocks payment overrides",()=>{
    const order={billing:{first_name:"Test",email:"test@example.com"},shipping:{},customer_id:0,customer_note:"",line_items:[{product_id:123,quantity:1}]};
    expect(orderCreate.safeParse(order).success).toBe(true);
    expect(orderCreate.safeParse({...order,set_paid:true}).success).toBe(false);
    expect(orderCreate.safeParse({...order,line_items:[]}).success).toBe(false);
    expect(orderCreate.safeParse({...order,line_items:[{product_id:123,quantity:0}]}).success).toBe(false);
  });
  it("accepts explicit item removal, rejects arbitrary order fields",()=>{
    expect(orderEdit.safeParse({id:1,line_items:[{id:3,quantity:0}]}).success).toBe(true);
    expect(orderEdit.safeParse({id:1,total:"0"}).success).toBe(false);
    expect(statusEdit.safeParse({id:1,status:"processing"}).success).toBe(true);
    expect(statusEdit.safeParse({id:1,status:"invalid"}).success).toBe(false);
  });
  it("allows trash only for explicitly unpaid orders without refunds",()=>{
    expect(mayTrashOrder({status:"pending",date_paid:null,refunds:[]})).toBe(true);
    expect(mayTrashOrder({status:"pending",refunds:[]})).toBe(false);
    expect(mayTrashOrder({status:"completed",date_paid:null,refunds:[]})).toBe(false);
    expect(mayTrashOrder({status:"cancelled",date_paid:"2026-12-25",refunds:[]})).toBe(false);
    expect(mayTrashOrder({status:"cancelled",date_paid:null,refunds:[{}]})).toBe(false);
  });
  it("restricts mutation roles and validates pagination",()=>{
    expect(canManageCommerce("owner")).toBe(true);
    expect(canManageCommerce("manager")).toBe(true);
    expect(canManageCommerce("fulfillment")).toBe(false);
    expect(parseListQuery("https://test.example/api?page=2&q=abc&status=pending")).toEqual({page:2,q:"abc",status:"pending"});
    expect(()=>parseListQuery("https://test.example/api?page=-1")).toThrow();
  });
});
