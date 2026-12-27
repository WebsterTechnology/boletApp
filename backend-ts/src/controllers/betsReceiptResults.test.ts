import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({other:vi.fn(),bolet:vi.fn(),draws:vi.fn(),query:vi.fn()}));
vi.mock("../models",()=>({
  DeChif:{findAll:mocks.bolet},YonChif:{findAll:mocks.other},TwaChif:{findAll:mocks.other},
  Katchif:{findAll:mocks.other},Maryaj:{findAll:mocks.other},DrawResult:{findAll:mocks.draws},sequelize:{query:mocks.query},
}));
vi.mock("../middleware/authenticate",()=>({currentUser:()=>({id:123})}));
import {getAllMyBets} from "./betsController";
const app=express();app.get("/api/bets/me",getAllMyBets);
const result={id:1,location:"Georgia",drawDate:"2026-12-24",drawTime:"22:00",receiptStart:"2026-12-24T15:00",firstLo:"611",secondLo:"44",thirdLo:"77"};
const bet=(id:number,createdAt:string,extra:object={})=>({id,receiptId:"test",location:"Georgia",number:"11",pwen:10,status:"pending",createdAt:new Date(createdAt),...extra});
beforeEach(()=>{
 vi.clearAllMocks();mocks.other.mockResolvedValue([]);mocks.query.mockResolvedValue([]);mocks.draws.mockResolvedValue([result]);
});
describe("receipt result annotation",()=>{
 it("queries only the authenticated user's receipts and attaches a verified result without changing stake totals",async()=>{
   mocks.bolet.mockResolvedValue([bet(1,"2026-12-25T02:39:00Z"),bet(2,"2026-12-25T02:39:10Z",{number:"99"})]);
   const response=await request(app).get("/api/bets/me");
   expect(response.status).toBe(200);expect(response.body.totalPwen).toBe(20);
   expect(mocks.bolet).toHaveBeenCalledWith(expect.objectContaining({where:{userId:123}}));
   expect(response.body.items.every((row:any)=>row.publishedDraw.id===1&&row.status==="pending")).toBe(true);
 });
 it("does not link an incomplete receipt, cancelled bets, another location, or a different date",async()=>{
   mocks.bolet.mockResolvedValue([
     bet(1,"2026-12-25T02:39:00Z"),bet(2,"2026-12-25T03:01:00Z"),
     bet(3,"2026-12-25T02:39:00Z",{receiptId:"cancelled",status:"cancelled"}),
     bet(4,"2026-12-25T02:39:00Z",{receiptId:"wrong",location:"Florida"}),
   ]);
   const response=await request(app).get("/api/bets/me");
   expect(response.status).toBe(200);expect(response.body.items.every((row:any)=>!row.publishedDraw)).toBe(true);
 });
 it("serves the original receipt if the result lookup fails",async()=>{
   mocks.bolet.mockResolvedValue([bet(1,"2026-12-25T02:39:00Z")]);mocks.draws.mockRejectedValueOnce(Error("Unavailable"));
   const response=await request(app).get("/api/bets/me");
   expect(response.status).toBe(200);expect(response.body.items[0].publishedDraw).toBeUndefined();
 });
});
