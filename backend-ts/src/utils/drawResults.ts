// Published draw history is informational only; it never settles tickets or
// changes wallet balances. Keep all number fields as strings for leading zeroes.
export const DRAW_LOCATIONS = ["New York", "Florida", "Georgia"] as const;
export type DrawLocation = typeof DRAW_LOCATIONS[number];

export function isDrawLocation(value: unknown): value is DrawLocation {
  return DRAW_LOCATIONS.includes(value as DrawLocation);
}

export type DrawResultInput = {
  location: DrawLocation;
  drawDate: string;
  drawTime: string;
  firstLo: string;
  secondLo: string;
  thirdLo: string;
  loto4?: string | null;
  receiptStart?: string | null;
};

export function easternNow(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(now);
  const part = (key: Intl.DateTimeFormatPartTypes) => parts.find(p => p.type === key)?.value ?? "";
  return { date: `${part("year")}-${part("month")}-${part("day")}`, time: `${part("hour")}:${part("minute")}` };
}

export function isDrawDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T00:00:00Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function validateDrawResult(raw: unknown, now = new Date()): DrawResultInput | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const value = raw as Record<string, unknown>;
  if (Object.keys(value).some(k => !["location", "drawDate", "drawTime", "firstLo", "secondLo", "thirdLo", "loto4", "receiptStart"].includes(k))) return null;
  const { location, drawDate, drawTime, firstLo, secondLo, thirdLo, loto4, receiptStart } = value;
  if (!isDrawLocation(location) || !isDrawDate(drawDate) ||
      typeof drawTime !== "string" || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(drawTime) ||
      typeof firstLo !== "string" || !/^\d{3}$/.test(firstLo) ||
      typeof secondLo !== "string" || !/^\d{2}$/.test(secondLo) ||
      typeof thirdLo !== "string" || !/^\d{2}$/.test(thirdLo)) return null;
  if (loto4 !== undefined && loto4 !== null && (typeof loto4 !== "string" || !/^\d{4}$/.test(loto4))) return null;
  const eastern = easternNow(now);
  if (drawDate > eastern.date || (drawDate === eastern.date && drawTime > eastern.time)) return null;
  if (receiptStart !== undefined && receiptStart !== null &&
      (!isReceiptStart(receiptStart) || receiptStart >= drawDate + "T" + drawTime)) return null;
  return { location, drawDate, drawTime, firstLo, secondLo, thirdLo,
    ...(loto4 !== undefined ? {loto4: loto4 as string | null} : {}),
    ...(receiptStart !== undefined ? {receiptStart: receiptStart as string | null} : {}) };
}

export function readResultsOffset(raw: unknown): number | null {
  if (raw === undefined) return 0;
  if (typeof raw !== "string" || !/^\d{1,6}$/.test(raw)) return null;
  const n = Number(raw);
  return n <= 100000 ? n : null;
}

export function isReceiptStart(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/.test(value) && isDrawDate(value.slice(0, 10));
}

export type ReceiptDraw = DrawResultInput & {id: number};
export function receiptMoment(createdAt: unknown): string | null {
  const date = createdAt instanceof Date ? createdAt : typeof createdAt === "string" ? new Date(createdAt) : null;
  if (!date || !Number.isFinite(date.getTime())) return null;
  const eastern = easternNow(date);
  return eastern.date + "T" + eastern.time;
}

// A historic receipt has no stored draw ID. Match only a deliberately
// configured, non-overlapping sales window. Never guess from a recent draw.
export function matchReceiptDraw(location: unknown, createdAt: unknown, results: ReceiptDraw[]): ReceiptDraw | undefined {
  if (!isDrawLocation(location)) return;
  const moment = receiptMoment(createdAt);
  if (!moment) return;
  const matches = results.filter(row => row.location === location && isReceiptStart(row.receiptStart) &&
    row.receiptStart <= moment && moment < row.drawDate + "T" + row.drawTime);
  return matches.length === 1 ? matches[0] : undefined;
}
