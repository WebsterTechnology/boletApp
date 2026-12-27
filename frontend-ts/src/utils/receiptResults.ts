import type { DrawResult } from "../api/drawResults";
import { validDrawInput } from "../api/drawResults";

export type ReceiptBoletRow = {
  type?: string; numbers?: string; number?: string; pwen?: number; amount?: number;
  status?: string; publishedDraw?: DrawResult;
};

export type MatchedLo = {position: "Premye Lò" | "Dezyèm Lò" | "Twazyèm Lò"; multiplier: 60 | 20 | 10; gain: number};

// Receipt-only arithmetic. Never update the ticket's settlement status,
// claim records, financial ledgers or wallet balances from this calculation.
export function matchedBolet(row: ReceiptBoletRow, location: string): MatchedLo[] {
  const result = row.publishedDraw;
  const number = row.numbers ?? row.number;
  if (row.type?.toLowerCase().replace(/\s+/g, "") !== "dechif" ||
      ["void", "cancelled", "lost"].includes(row.status ?? "") ||
      !result || !result.receiptStart || result.location !== location || !validDrawInput(result) ||
      typeof number !== "string" || !/^\d{2}$/.test(number)) return [];
  const amount = Number(row.pwen ?? row.amount);
  if (!Number.isSafeInteger(amount) || amount <= 0 || amount > Number.MAX_SAFE_INTEGER/60) return [];
  const positions = [
    {number:result.firstLo.slice(-2),position:"Premye Lò",multiplier:60},
    {number:result.secondLo,position:"Dezyèm Lò",multiplier:20},
    {number:result.thirdLo,position:"Twazyèm Lò",multiplier:10},
  ] as const;
  return positions.filter(lo => lo.number === number)
    .map(lo => ({position:lo.position,multiplier:lo.multiplier,gain:amount * lo.multiplier}));
}
