export const drawLocations = ["New York", "Florida", "Georgia"] as const;
export type DrawLocation = typeof drawLocations[number];
export type DrawInput = {
  location: DrawLocation;
  drawDate: string;
  drawTime: string;
  firstLo: string;
  secondLo: string;
  thirdLo: string;
  loto4?: string | null;
  receiptStart?: string | null;
};
export type DrawResult = DrawInput & { id: number };

const API = (import.meta.env.VITE_API_URL || "http://localhost:3001").replace(/\/$/, "");

export function isDrawLocation(value: unknown): value is DrawLocation {
  return drawLocations.includes(value as DrawLocation);
}
export function validDrawInput(value: DrawInput) {
  return isDrawLocation(value.location) && /^\d{4}-\d{2}-\d{2}$/.test(value.drawDate) &&
    /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value.drawTime) &&
    /^\d{3}$/.test(value.firstLo) && /^\d{2}$/.test(value.secondLo) && /^\d{2}$/.test(value.thirdLo) &&
    (value.loto4 == null || (typeof value.loto4 === "string" && /^\d{4}$/.test(value.loto4))) &&
    (value.receiptStart == null || (/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/.test(value.receiptStart) && value.receiptStart < value.drawDate + "T" + value.drawTime));
}
export function drawBalls(firstLo: string, secondLo: string, thirdLo: string): [string, string, string, string] {
  return [firstLo.slice(0, 1), firstLo.slice(1), secondLo, thirdLo];
}
export function easternDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const part = (key: Intl.DateTimeFormatPartTypes) => parts.find(p => p.type === key)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}
export function displayDrawDate(value: string) {
  const dayNames = ["Dimanch", "Lendi", "Madi", "Mèkredi", "Jedi", "Vandredi", "Samdi"];
  const months = ["Janvye", "Fevriye", "Mas", "Avril", "Me", "Jen", "Jiyè", "Out", "Septanm", "Oktòb", "Novanm", "Desanm"];
  const d = new Date(value + "T00:00:00Z");
  if (!Number.isFinite(d.getTime())) return value;
  return `${dayNames[d.getUTCDay()]} ${d.getUTCDate()} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
export function displayDrawTime(value: string) {
  const [hour, minute] = value.split(":").map(Number);
  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`;
}
async function readResponse(response: Response) {
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(typeof data?.message === "string" ? data.message : "Sèvis la pa disponib kounye a.");
  return data;
}
export async function listDrawResults(location: DrawLocation, offset = 0, signal?: AbortSignal): Promise<{items: DrawResult[]; hasMore: boolean}> {
  const query = new URLSearchParams({location, offset: String(offset)});
  const data = await readResponse(await fetch(API + "/api/draw-results?" + query, { cache: "no-store", signal }));
  if (!Array.isArray(data?.items) || typeof data.hasMore !== "boolean" ||
    data.items.some((row: DrawResult) => !row || !Number.isInteger(row.id) || !validDrawInput(row) || row.location !== location)) {
    throw new Error("Rezilta yo pa disponib kounye a.");
  }
  return data;
}
export async function publishDrawResult(input: DrawInput): Promise<DrawResult> {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Tanpri konekte kòm administratè.");
  return readResponse(await fetch(API + "/api/draw-results", {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    body: JSON.stringify(input),
  }));
}
export async function updateDrawResult(id: number, input: DrawInput): Promise<DrawResult> {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Tanpri konekte kòm administratè.");
  return readResponse(await fetch(API + "/api/draw-results/" + id, {
    method: "PATCH", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    body: JSON.stringify(input),
  }));
}
export async function deleteDrawResult(id: number): Promise<void> {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Tanpri konekte kòm administratè.");
  await readResponse(await fetch(API + "/api/draw-results/" + id, {
    method: "DELETE", headers: { Authorization: "Bearer " + token },
  }));
}
