import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { UniqueConstraintError } from "sequelize";
import { easternNow, matchReceiptDraw, validateDrawResult } from "../utils/drawResults";

const mocks = vi.hoisted(() => ({ findAll: vi.fn(), create: vi.fn(), update: vi.fn() }));
vi.mock("../models", () => ({ DrawResult: mocks }));
vi.mock("../middleware/authenticate", () => ({
  authenticate: (req: any, res: any, next: () => void) => {
    if (!req.headers.authorization) return res.status(401).json({ message: "No token" });
    req.user = { id: 42, isAdmin: req.headers.authorization === "Bearer admin" };
    next();
  },
  currentUser: (req: any) => req.user,
}));
import drawResultsRoutes from "./drawResultsRoutes";
import migration from "../migrations/20261227000000-draw-results";
import corrections from "../migrations/20261227010000-draw-result-corrections";

const app = express();
app.use(express.json());
app.use("/api/draw-results", drawResultsRoutes);

const result = { location: "Florida", drawDate: "2026-12-26", drawTime: "23:45", firstLo: "669", secondLo: "12", thirdLo: "37" } as const;
const earlier = { ...result, firstLo: "006", secondLo: "09", thirdLo: "00", drawTime: "15:30" };
beforeEach(() => {
  vi.clearAllMocks();
  mocks.create.mockImplementation(async (data) => ({ ...data, id: 1, createdAt: new Date() }));
  mocks.update.mockImplementation(async (data, options) => options.returning ? [1, [{ ...result, ...data, id: 1 }]] : [1]);
  mocks.findAll.mockResolvedValue([{ ...result, id: 1, createdBy: 42 }, { ...earlier, id: 2, createdBy: 42 }]);
});

describe("independent draw-result history", () => {
  it("preserves leading zeroes and accepts only the three defined locations, dates and times", () => {
    expect(validateDrawResult(earlier, new Date("2026-12-27T16:00:00Z"))).toEqual(earlier);
    expect(easternNow(new Date("2026-12-27T04:50:00Z"))).toEqual({ date: "2026-12-26", time: "23:50" });
    for (const value of [
      { ...result, firstLo: "69" }, { ...result, secondLo: "012" }, { ...result, thirdLo: 37 },
      { ...result, location: "Texas" }, { ...result, drawDate: "2026-02-31" },
      { ...result, drawTime: "24:00" }, { ...result, drawDate: "2027-01-01" },
      { ...result, createdBy: 1 }, { ...result, drawDate: "2026-12-27", drawTime: "17:00" },
    ]) expect(validateDrawResult(value, new Date("2026-12-27T16:00:00Z"))).toBeNull();
  });
  it("returns public history sorted by location/date/time without admin identifiers", async () => {
    const response = await request(app).get("/api/draw-results?location=Florida");
    expect(response.status).toBe(200);
    expect(response.body.items).toEqual([{ ...result, id: 1 }, { ...earlier, id: 2 }]);
    expect(response.body.hasMore).toBe(false);
    expect(response.headers["cache-control"]).toBe("no-store");
    expect(mocks.findAll).toHaveBeenCalledWith(expect.objectContaining({
      where: { location: "Florida", deletedAt: null }, order: [["drawDate", "DESC"], ["drawTime", "DESC"], ["id", "DESC"]], limit: 31, offset: 0,
    }));
  });
  it("paginates results without exposing another location", async () => {
    mocks.findAll.mockResolvedValue(Array.from({ length: 31 }, (_, i) => ({ ...result, location: "Georgia", id: i + 1 })));
    const response = await request(app).get("/api/draw-results?location=Georgia&offset=30");
    expect(response.body.items).toHaveLength(30);
    expect(response.body.hasMore).toBe(true);
    expect(mocks.findAll).toHaveBeenCalledWith(expect.objectContaining({ where: { location: "Georgia", deletedAt: null }, offset: 30 }));
    expect((await request(app).get("/api/draw-results?location=invalid")).status).toBe(400);
    expect((await request(app).get("/api/draw-results?location=Florida&offset=-1")).status).toBe(400);
  });
  it("rejects unauthenticated and non-admin publication", async () => {
    expect((await request(app).post("/api/draw-results").send(result)).status).toBe(401);
    expect((await request(app).post("/api/draw-results").set("Authorization", "Bearer user").send(result)).status).toBe(403);
    expect(mocks.create).not.toHaveBeenCalled();
  });
  it("publishes a verified admin result without altering any financial or ticket state", async () => {
    const response = await request(app).post("/api/draw-results").set("Authorization", "Bearer admin").send(result);
    expect(response.status).toBe(201);
    expect(response.body).toEqual({ ...result, id: 1 });
    expect(mocks.create).toHaveBeenCalledWith({ ...result, createdBy: 42 });
  });
  it("rejects malformed input and duplicate location/date/time without overwriting the result", async () => {
    expect((await request(app).post("/api/draw-results").set("Authorization", "Bearer admin").send({...result, firstLo: "69"})).status).toBe(400);
    expect(mocks.create).not.toHaveBeenCalled();
    mocks.create.mockRejectedValueOnce(new UniqueConstraintError({}));
    const response = await request(app).post("/api/draw-results").set("Authorization", "Bearer admin").send(result);
    expect(response.status).toBe(409);
  });
  it("migration creates only the new table and its integrity constraints in a transaction", async () => {
    const transaction = {};
    const qi = { createTable: vi.fn(), addConstraint: vi.fn(), sequelize: {
      transaction: vi.fn(async (fn) => fn(transaction)), query: vi.fn()
    }};
    await migration.up({ context: qi as any, name: "draw-results", path: "draw-results" });
    expect(qi.createTable).toHaveBeenCalledTimes(1);
    expect(qi.createTable).toHaveBeenCalledWith("draw_results", expect.any(Object), { transaction });
    expect(qi.addConstraint).toHaveBeenCalledWith("draw_results", expect.objectContaining({ fields: ["location", "drawDate", "drawTime"], type: "unique", transaction }));
    expect(qi.sequelize.query).toHaveBeenCalledWith(expect.stringContaining('ALTER TABLE "draw_results"'), { transaction });
  });
});

describe("administrator corrections", () => {
  it("only an authenticated administrator may change or delete history", async () => {
    expect((await request(app).patch("/api/draw-results/1").send(result)).status).toBe(401);
    expect((await request(app).patch("/api/draw-results/1").set("Authorization","Bearer user").send(result)).status).toBe(403);
    expect((await request(app).delete("/api/draw-results/1").set("Authorization","Bearer user")).status).toBe(403);
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it("edits numbers with audit metadata and no client-controlled admin ID",async()=>{
    const updated={...result,firstLo:"006",secondLo:"09",thirdLo:"00"};
    const response=await request(app).patch("/api/draw-results/1").set("Authorization","Bearer admin").send(updated);
    expect(response.status).toBe(200);
    expect(response.body).toEqual({...updated,id:1,receiptStart:null});
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({...updated,updatedBy:42,updatedAt:expect.any(Date)}),
      {where:{id:1,deletedAt:null},returning:true});
    expect((await request(app).patch("/api/draw-results/1").set("Authorization","Bearer admin").send({...updated,updatedBy:1})).status).toBe(400);
    expect((await request(app).patch("/api/draw-results/invalid").set("Authorization","Bearer admin").send(updated)).status).toBe(400);
  });
  it("removes the result from public history while preserving audit metadata",async()=>{
    expect((await request(app).delete("/api/draw-results/1").set("Authorization","Bearer admin")).status).toBe(204);
    expect(mocks.update).toHaveBeenCalledWith({deletedAt:expect.any(Date),deletedBy:42},{where:{id:1,deletedAt:null}});
    mocks.update.mockResolvedValueOnce([0]);
    expect((await request(app).delete("/api/draw-results/1").set("Authorization","Bearer admin")).status).toBe(404);
  });
  it("blocks a conflicting edit and allows no implicit overwrite",async()=>{
    mocks.update.mockRejectedValueOnce(new UniqueConstraintError({}));
    expect((await request(app).patch("/api/draw-results/1").set("Authorization","Bearer admin").send(result)).status).toBe(409);
    mocks.update.mockResolvedValueOnce([0,[]]);
    expect((await request(app).patch("/api/draw-results/1").set("Authorization","Bearer admin").send(result)).status).toBe(404);
  });
  it("adds only audit columns and an active-only unique index",async()=>{
    const transaction={};
    const qi={addColumn:vi.fn(),removeConstraint:vi.fn(),addIndex:vi.fn(),sequelize:{transaction:vi.fn(async fn=>fn(transaction))}};
    await corrections.up({context:qi as any,name:"corrections",path:"corrections"});
    expect(qi.addColumn).toHaveBeenCalledTimes(4);
    expect(qi.addIndex).toHaveBeenCalledWith("draw_results",["location","drawDate","drawTime"],expect.objectContaining({unique:true,where:{deletedAt:null},transaction}));
  });
});

describe("receipt window matching (read only)",()=>{
  const configured={...result,id:1,receiptStart:"2026-12-26T15:30"};
  it("matches only the explicitly configured interval by location, including midnight boundaries",()=>{
    expect(matchReceiptDraw("Florida","2026-12-26T20:30:00Z",[configured])).toEqual(configured);
    expect(matchReceiptDraw("Florida","2026-12-27T04:44:59Z",[configured])).toEqual(configured);
    expect(matchReceiptDraw("Florida","2026-12-26T20:29:59Z",[configured])).toBeUndefined();
    expect(matchReceiptDraw("Florida","2026-12-27T04:45:00Z",[configured])).toBeUndefined();
    expect(matchReceiptDraw("Georgia","2026-12-26T21:00:00Z",[configured])).toBeUndefined();
    expect(matchReceiptDraw("Florida","2026-12-26T21:00:00Z",[{...result,id:1}])).toBeUndefined();
    expect(matchReceiptDraw("Florida","2026-12-26T21:00:00Z",[configured,{...configured,id:2,drawTime:"23:46"}])).toBeUndefined();
  });
  it("rejects a start after the draw, an invalid date and overlap before publication",async()=>{
    const now=new Date("2026-12-27T16:00:00Z");
    expect(validateDrawResult({...result,receiptStart:configured.receiptStart},now)).toEqual({...result,receiptStart:configured.receiptStart});
    for(const receiptStart of ["2026-12-26T23:45","2026-12-27T01:00","2026-02-31T08:00","2026-12-26T24:00"]){
      expect(validateDrawResult({...result,receiptStart},now)).toBeNull();
    }
    mocks.findAll.mockResolvedValueOnce([{drawDate:"2026-12-26",drawTime:"17:00"}]);
    const response=await request(app).post("/api/draw-results").set("Authorization","Bearer admin").send({...result,receiptStart:configured.receiptStart});
    expect(response.status).toBe(409);expect(mocks.create).not.toHaveBeenCalled();
  });
});

describe("independent Loto 4 publication",()=>{
 it("validates the separate result as exactly four digits, including zeros",()=>{
   const now=new Date("2026-12-27T16:00:00Z");
   expect(validateDrawResult({...result,loto4:"0086"},now)).toEqual({...result,loto4:"0086"});
   expect(validateDrawResult({...result,loto4:null},now)).toEqual({...result,loto4:null});
   for(const loto4 of ["008","00865","abcd",86," 0086"])expect(validateDrawResult({...result,loto4},now)).toBeNull();
 });
 it("registers independent Loto 4, publishes it in history, and supports correction with admin authorization",async()=>{
   const input={...result,loto4:"0086",receiptStart:"2026-12-26T15:30"};
   mocks.findAll.mockResolvedValueOnce([]);
   const posted=await request(app).post("/api/draw-results").set("Authorization","Bearer admin").send(input);
   expect(posted.status).toBe(201);expect(posted.body.loto4).toBe("0086");
   expect(mocks.create).toHaveBeenCalledWith({...input,createdBy:42});
   mocks.findAll.mockResolvedValueOnce([{...input,id:1,createdBy:42}]);
   const publicResult=await request(app).get("/api/draw-results?location=Florida");
   expect(publicResult.body.items[0].loto4).toBe("0086");
   expect(publicResult.body.items[0].createdBy).toBeUndefined();
   mocks.findAll.mockResolvedValueOnce([]);
   const patched=await request(app).patch("/api/draw-results/1").set("Authorization","Bearer admin").send({...input,loto4:"0042"});
   expect(patched.status).toBe(200);expect(patched.body.loto4).toBe("0042");
   expect(patched.body.receiptStart).toBe(input.receiptStart);
   expect((await request(app).patch("/api/draw-results/1").set("Authorization","Bearer user").send({...input,loto4:"9999"})).status).toBe(403);
 });
});
