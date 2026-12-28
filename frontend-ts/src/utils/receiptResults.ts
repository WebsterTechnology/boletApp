import type { DrawResult } from "../api/drawResults";
import { validDrawInput } from "../api/drawResults";

export type ReceiptBoletRow = {
  type?: string; numbers?: string; number?: string; pwen?: number; amount?: number;
  part1?: string; part2?: string;
  status?: string; publishedDraw?: DrawResult;
};

export type MatchedLo = {position: string; multiplier: 60 | 20 | 10 | 500 | 700 | 2500; gain: number};

// Receipt-only arithmetic. Never update the ticket's settlement status,
// claim records, financial ledgers or wallet balances from this calculation.
export function matchedBolet(row: ReceiptBoletRow, location: string): MatchedLo[] {
  const result = row.publishedDraw;
  const number = row.numbers ?? row.number;
  const type = row.type?.toLowerCase().replace(/\s+/g, "");
  if (["void", "cancelled", "lost"].includes(row.status ?? "") ||
      !result || !result.receiptStart || result.location !== location || !validDrawInput(result)) return [];
  const amount = Number(row.pwen ?? row.amount);
  if (!Number.isSafeInteger(amount) || amount <= 0) return [];
  const positions = [
    {number:result.firstLo.slice(-2),position:"Premye Lò",multiplier:60},
    {number:result.secondLo,position:"Dezyèm Lò",multiplier:20},
    {number:result.thirdLo,position:"Twazyèm Lò",multiplier:10},
  ] as const;
  const gain = (position: string, multiplier: MatchedLo["multiplier"]): MatchedLo[] =>
    amount <= Number.MAX_SAFE_INTEGER / multiplier ? [{position, multiplier, gain: amount * multiplier}] : [];
  if (type === "dechif") {
    return typeof number === "string" && /^\d{2}$/.test(number)
      ? positions.filter(lo => lo.number === number).flatMap(lo => gain(lo.position, lo.multiplier)) : [];
  }
  if (type === "twachif") {
    return number === result.firstLo ? gain("Premye Lò", 500) : [];
  }
  if (type === "maryaj") {
    const parts = row.part1 !== undefined || row.part2 !== undefined
      ? [row.part1, row.part2]
      : typeof number === "string" ? number.match(/^(\d{2})(?:\s*[xX×-]\s*)?(\d{2})$/)?.slice(1) : undefined;
    if (!parts || !parts.every(part => typeof part === "string" && /^\d{2}$/.test(part))) return [];
    const pair = [...parts].sort().join("-");
    // Maryaj is stored in sorted order; compare two distinct draw positions.
    return positions.flatMap((first, i) => positions.slice(i + 1).flatMap(second =>
      [first.number, second.number].sort().join("-") === pair
        ? gain(first.position + " + " + second.position, 700) : []));
  }
  if (type === "katchif") {
    return typeof result.loto4 === "string" && number === result.loto4 ? gain("Loto 4", 2500) : [];
  }
  return [];
}

// Display Maryaj as two numbers even when the legacy admin API returns four digits.
export function formatMaryajNumbers(row: ReceiptBoletRow): string | undefined {
  if (typeof row.part1 === "string" && /^\d{2}$/.test(row.part1) &&
      typeof row.part2 === "string" && /^\d{2}$/.test(row.part2)) return row.part1 + " x " + row.part2;
  const match = (row.numbers ?? row.number)?.match(/^(\d{2})(?:\s*[xX×-]\s*)?(\d{2})$/);
  return match ? match[1] + " x " + match[2] : undefined;
}

// When the separate result has not been entered, the displayed gain is a
// subtotal of known results, not a final claim that the Loto 4 row lost.
export function missingLoto4Result(rows: ReceiptBoletRow[]): boolean {
  return rows.some(row => row.type?.toLowerCase().replace(/\s+/g, "") === "katchif" &&
    !["void", "cancelled", "lost"].includes(row.status ?? "") &&
    row.publishedDraw && !row.publishedDraw.loto4);
}
