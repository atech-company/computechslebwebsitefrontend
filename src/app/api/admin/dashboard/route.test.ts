import {beforeEach,describe,expect,it,vi} from "vitest";
const mocks=vi.hoisted(()=>({session:vi.fn(),snapshot:vi.fn()}));
vi.mock("@/lib/admin/auth",()=>({getAdminSession:mocks.session}));
vi.mock("@/lib/admin/dashboard",()=>({getDashboardSnapshot:mocks.snapshot}));
import {GET} from "./route";
beforeEach(()=>{vi.resetAllMocks();mocks.snapshot.mockResolvedValue({updatedAt:"2026-12-23T00:00:00Z",orders:null,inventory:null});});
describe("dashboard access",()=>{
  it("rejects anonymous requests before reading data",async()=>{mocks.session.mockResolvedValue(null);expect((await GET()).status).toBe(401);expect(mocks.snapshot).not.toHaveBeenCalled();});
  it("rejects roles without analytics permission",async()=>{mocks.session.mockResolvedValue({role:"editor"});expect((await GET()).status).toBe(403);expect(mocks.snapshot).not.toHaveBeenCalled();});
  it("returns an authorized private snapshot",async()=>{mocks.session.mockResolvedValue({role:"owner"});const res=await GET();expect(res.status).toBe(200);expect(res.headers.get("cache-control")).toContain("no-store");expect(await res.json()).toMatchObject({orders:null,inventory:null});});
});
