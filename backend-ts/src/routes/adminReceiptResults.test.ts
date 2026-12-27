import express from "express";
import request from "supertest";
import {beforeEach,describe,expect,it,vi} from "vitest";
const mocks=vi.hoisted(()=>({other:vi.fn(),bolet:vi.fn(),draws:vi.fn(),query:vi.fn()}));
vi.mock("../models",()=>({
  DeChif:{findAll:mocks.bolet},YonChif:{findAll:mocks.other},TwaChif:{findAll:mocks.other},
  Katchif:{findAll:mocks.other},Maryaj:{findAll:mocks.other},User:{},DrawResult:{findAll:mocks.draws},sequelize:{query:mocks.query},
}));
vi.mock("../middleware/authenticate",()=>({authenticate:(_req:any,_res:any,next:any)=>next()}));
vi.mock("../middleware/adminOnly",()=>({adminOnly:(req:any,res:any,next:any)=>req.header("x-test-admin")==="yes"?next():res.sendStatus(403)}));
import router from "./adminBetsRoutes";
const app=express();app.use("/api/admin/bets",router);
const draw={id:15,location:"Georgia",drawDate:"2026-12-27",drawTime:"13:31",firstLo:"122",secondLo:"24",thirdLo:"25",receiptStart:"2026-12-27T12:31"};
const bet=(id:number,userId:number,createdAt:string)=>({id,userId,receiptId:"synthetic",location:"Georgia",number:"22",pwen:2,status:"pending",createdAt:new Date(createdAt)});
beforeEach(()=>{
  vi.clearAllMocks();mocks.other.mockResolvedValue([]);mocks.query.mockResolvedValue([]);mocks.draws.mockResolvedValue([draw]);
  mocks.bolet.mockResolvedValue([bet(1,1,"2026-12-27T18:30:00Z"),bet(2,2,"2026-12-27T18:31:00Z")]);
});
describe("Admin read-only receipt annotations",()=>{
  it("uses a confirmed window, separates users, and keeps status unchanged",async()=>{
    const r=await request(app).get("/api/admin/bets").set("x-test-admin","yes");
    expect(r.status).toBe(200);expect(r.header["cache-control"]).toBe("private, no-store");
    expect(r.body.items.find((b:any)=>b.id===1).publishedDraw).toEqual(draw);
    expect(r.body.items.find((b:any)=>b.id===2).publishedDraw).toBeUndefined();
    expect(r.body.items.every((b:any)=>b.status==="pending" && b.pwen===2)).toBe(true);
  });
  it("ignores results missing the receipt period",async()=>{
    mocks.draws.mockResolvedValue([{...draw,receiptStart:null}]);
    const r=await request(app).get("/api/admin/bets").set("x-test-admin","yes");
    expect(r.body.items.every((b:any)=>!b.publishedDraw)).toBe(true);
  });
  it("does not annotate partial filtered receipts or unauthenticated reads",async()=>{
    const filtered=await request(app).get("/api/admin/bets?status=pending").set("x-test-admin","yes");
    expect(filtered.body.items.every((b:any)=>!b.publishedDraw)).toBe(true);
    const denied=await request(app).get("/api/admin/bets");
    expect(denied.status).toBe(403);expect(mocks.draws).not.toHaveBeenCalled();
  });
});
