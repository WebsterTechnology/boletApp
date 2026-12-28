import { Op } from "sequelize";
import { DrawResult } from "../models";
import { isDrawLocation, matchReceiptDraw, receiptMoment, type ReceiptDraw } from "./drawResults";

interface ReceiptRow {
  id: number;
  userId?: number;
  receiptId?: string;
  type: string;
  status: string;
  draw: string | null;
  createdAt: Date | string;
  publishedDraw?: ReceiptDraw;
}

// Shared read-only annotation for complete receipt lists. Never settles tickets.
export async function annotateReceiptDraws<T extends ReceiptRow>(items: T[]): Promise<void> {
    // Informational receipt annotations, never settlement or payment.
    // A result-service outage must not prevent customers reading their receipts.
    const eligibleTypes = new Set(["dechif", "twachif", "maryaj", "katchif"]);
    const eligibleRows = items.filter(row => eligibleTypes.has(row.type) &&
      row.status !== "void" && row.status !== "cancelled" && row.status !== "lost" && isDrawLocation(row.draw));
    if (eligibleRows.length) {
      const eligibleSet = new Set(eligibleRows);
      try {
        const moments = eligibleRows.map(row => receiptMoment(row.createdAt)).filter((value): value is string => value !== null).sort();
        if (moments.length) {
          const locations = [...new Set(eligibleRows.map(row => row.draw).filter(isDrawLocation))];
          const results = await DrawResult.findAll({
            where: {[Op.or]: locations.map(location => ({location})), deletedAt: null,
              receiptStart: {[Op.lte]: moments[moments.length - 1]},
              drawDate: {[Op.gte]: moments[0].slice(0, 10)}},
            attributes: ["id", "location", "drawDate", "drawTime", "firstLo", "secondLo", "thirdLo", "loto4", "receiptStart"],
            raw: true,
          }) as unknown as ReceiptDraw[];
          // Group a receipt across its games. If its rows span two
          // different windows or any are unassigned, withhold the annotation.
          const groups = new Map<string, T[]>();
          for (const row of items) {
            const key = JSON.stringify([row.userId ?? null, row.receiptId || `old-${row.id}`, row.draw]);
            const group = groups.get(key) || []; group.push(row); groups.set(key, group);
          }
          for (const group of groups.values()) {
            if (!group.some(row => eligibleSet.has(row))) continue;
            const matches = group.map(row => matchReceiptDraw(row.draw, row.createdAt, results));
            const result = matches[0];
            if (result && matches.every(row => row?.id === result.id)) {
              for (const row of group) if (eligibleSet.has(row)) row.publishedDraw = result;
            }
          }
        }
      } catch { /* Leave annotations absent; original receipt remains available. */ }
    }
}
