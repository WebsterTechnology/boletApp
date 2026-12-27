import {describe,it,expect} from "vitest";
import {BRASILIA,EASTERN,convertWallTime,convertDrawForm,todayInZone,brasiliaClock,brasiliaDrawDateTime,brasiliaReceiptStart} from "../src/utils/drawTimeZone";
import type {DrawInput} from "../src/api/drawResults";
describe("explicit draw time zones",()=>{
 it("converts Brasília 15:00 to New York 13:00 in December and 14:00 during NY daylight time",()=>{
   expect(convertWallTime("2026-12-27T15:00",BRASILIA,EASTERN)).toBe("2026-12-27T13:00");
   expect(convertWallTime("2026-07-27T15:00",BRASILIA,EASTERN)).toBe("2026-07-27T14:00");
   expect(convertWallTime("2026-12-27T13:00",EASTERN,BRASILIA)).toBe("2026-12-27T15:00");
 });
 it("converts calendar dates across midnight",()=>{
   expect(convertWallTime("2026-12-28T00:45",BRASILIA,EASTERN)).toBe("2026-12-27T22:45");
   expect(convertWallTime("2026-12-27T23:45",EASTERN,BRASILIA)).toBe("2026-12-28T01:45");
   expect(todayInZone(BRASILIA,new Date("2026-12-28T03:30:00Z"))).toBe("2026-12-28");
   expect(todayInZone(EASTERN,new Date("2026-12-28T03:30:00Z"))).toBe("2026-12-27");
 });
 it("rejects invalid dates, DST gaps and ambiguous local times",()=>{
   expect(convertWallTime("2026-02-31T12:00",BRASILIA,EASTERN)).toBeNull();
   expect(convertWallTime("2026-03-08T02:30",EASTERN,BRASILIA)).toBeNull();
   expect(convertWallTime("2026-11-01T01:30",EASTERN,BRASILIA)).toBeNull();
   expect(convertWallTime("2026-11-01T02:30",BRASILIA,EASTERN)).toBeNull();
 });
 it("converts draw time and start of receipt period independently and supports lossless editing",()=>{
   const local:DrawInput={location:"Georgia",drawDate:"2026-12-27",drawTime:"15:00",receiptStart:"2026-12-27T14:30",firstLo:"103",secondLo:"04",thirdLo:"06"};
   const canonical=convertDrawForm(local,BRASILIA,EASTERN);
   expect(canonical).toEqual({...local,drawTime:"13:00",receiptStart:"2026-12-27T12:30"});
   expect(convertDrawForm(canonical!,EASTERN,BRASILIA)).toEqual(local);
   expect(convertDrawForm({...local,receiptStart:null},BRASILIA,EASTERN)?.receiptStart).toBeNull();
 });
});

it("shows the same Brasília clock regardless of viewer timezone",()=>{
 expect(brasiliaClock(new Date("2026-12-27T20:19:09Z"))).toBe("17:19:09");
 expect(brasiliaClock(new Date("2026-12-28T03:00:00Z"))).toBe("00:00:00");
 expect(brasiliaDrawDateTime({drawDate:"2026-12-27",drawTime:"23:45"})).toBe("2026-12-28 01:45 (Brasília)");
 expect(brasiliaReceiptStart("2026-12-27T13:30")).toBe("2026-12-27 15:30 (Brasília)");
});
