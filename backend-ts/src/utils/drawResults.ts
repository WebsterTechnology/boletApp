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
  if (Object.keys(value).some(k => !["location", "drawDate", "drawTime", "firstLo", "secondLo", "thirdLo"].includes(k))) return null;
  const { location, drawDate, drawTime, firstLo, secondLo, thirdLo } = value;
  if (!isDrawLocation(location) || !isDrawDate(drawDate) ||
      typeof drawTime !== "string" || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(drawTime) ||
      typeof firstLo !== "string" || !/^\d{3}$/.test(firstLo) ||
      typeof secondLo !== "string" || !/^\d{2}$/.test(secondLo) ||
      typeof thirdLo !== "string" || !/^\d{2}$/.test(thirdLo)) return null;
  const eastern = easternNow(now);
  if (drawDate > eastern.date || (drawDate === eastern.date && drawTime > eastern.time)) return null;
  return { location, drawDate, drawTime, firstLo, secondLo, thirdLo };
}

export function readResultsOffset(raw: unknown): number | null {
  if (raw === undefined) return 0;
  if (typeof raw !== "string" || !/^\d{1,6}$/.test(raw)) return null;
  const n = Number(raw);
  return n <= 100000 ? n : null;
}
