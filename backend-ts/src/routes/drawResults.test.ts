import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { UniqueConstraintError } from "sequelize";
import { easternNow, validateDrawResult } from "../utils/drawResults";

const mocks = vi.hoisted(() => ({ findAll: vi.fn(), create: vi.fn() }));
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

const app = express();
app.use(express.json());
app.use("/api/draw-results", drawResultsRoutes);

const result = { location: "Florida", drawDate: "2026-12-26", drawTime: "23:45", firstLo: "669", secondLo: "12", thirdLo: "37" } as const;
const earlier = { ...result, firstLo: "006", secondLo: "09", thirdLo: "00", drawTime: "15:30" };
beforeEach(() => {
  vi.clearAllMocks();
  mocks.create.mockImplementation(async (data) => ({ ...data, id: 1, createdAt: new Date() }));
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
      where: { location: "Florida" }, order: [["drawDate", "DESC"], ["drawTime", "DESC"], ["id", "DESC"]], limit: 31, offset: 0,
    }));
  });
  it("paginates results without exposing another location", async () => {
    mocks.findAll.mockResolvedValue(Array.from({ length: 31 }, (_, i) => ({ ...result, location: "Georgia", id: i + 1 })));
    const response = await request(app).get("/api/draw-results?location=Georgia&offset=30");
    expect(response.body.items).toHaveLength(30);
    expect(response.body.hasMore).toBe(true);
    expect(mocks.findAll).toHaveBeenCalledWith(expect.objectContaining({ where: { location: "Georgia" }, offset: 30 }));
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
