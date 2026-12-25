import { beforeEach,describe,expect,it,vi } from "vitest";
const mocks=vi.hoisted(()=>({rest:vi.fn(),withHeaders:vi.fn()}));
vi.mock("server-only",()=>({}));
vi.mock("@/lib/woocommerce/server-rest",()=>({restFetch:mocks.rest,restFetchWithHeaders:mocks.withHeaders}));
import { removeCustomer,editCustomer,createOrder,editOrder,trashOrder } from "./commerce-crud";
beforeEach(()=>vi.resetAllMocks());
describe("WooCommerce CRUD safety",()=>{
  it("rejects noncustomer records before a write",async()=>{
    mocks.rest.mockResolvedValueOnce({id:1,role:"administrator"});
    await expect(removeCustomer(1)).rejects.toThrow("regular WooCommerce");
    expect(mocks.rest).toHaveBeenCalledTimes(1);
  });
  it("protects existing customer order history",async()=>{
    mocks.rest.mockResolvedValueOnce({id:1,role:"customer",orders_count:1}).mockResolvedValueOnce([{id:5}]);
    await expect(removeCustomer(1)).rejects.toThrow("order history");
    expect(mocks.rest).toHaveBeenCalledTimes(2);
  });
  it("requires explicit unpaid and refund-free status to trash",async()=>{
    mocks.rest.mockResolvedValueOnce({id:1,status:"completed",date_paid:null,refunds:[]});
    await expect(trashOrder(1)).rejects.toThrow("Only unpaid");
    expect(mocks.rest).toHaveBeenCalledTimes(1);
    mocks.rest.mockResolvedValueOnce({id:1,status:"pending",date_paid:null,refunds:[]}).mockResolvedValueOnce({id:1});
    await trashOrder(1);
    expect(mocks.rest).toHaveBeenLastCalledWith("/orders/1?force=false",{method:"DELETE"});
  });
  it("does not allow editing paid order amounts",async()=>{
    mocks.rest.mockResolvedValueOnce({id:1,status:"completed",date_paid:"2026-12-25",refunds:[],line_items:[]});
    await expect(editOrder({id:1,line_items:[{product_id:2,quantity:1}]})).rejects.toThrow("unpaid pending");
    expect(mocks.rest).toHaveBeenCalledTimes(1);
  });
  it("creates pending orders without setting paid or allowing arbitrary products",async()=>{
    const fields={billing:{first_name:"Test",email:"test@example.com"},shipping:{},customer_id:0,customer_note:"",line_items:[{product_id:2,quantity:1}]};
    mocks.rest.mockResolvedValueOnce([{id:2,type:"simple",status:"publish",purchasable:true}]).mockResolvedValueOnce({id:42,status:"pending"});
    await createOrder(fields);
    expect(mocks.rest).toHaveBeenLastCalledWith("/orders",expect.objectContaining({method:"POST",body:JSON.stringify({...fields,status:"pending",set_paid:false})}));
  });
});
