import { Router } from "express";
import { Op, UniqueConstraintError } from "sequelize";
import { DrawResult } from "../models";
import { authenticate, currentUser } from "../middleware/authenticate";
import { adminOnly } from "../middleware/adminOnly";
import { isDrawLocation, readResultsOffset, validateDrawResult, type DrawResultInput } from "../utils/drawResults";

const router = Router();
const publicFields = ["id", "location", "drawDate", "drawTime", "firstLo", "secondLo", "thirdLo", "loto4", "receiptStart"] as const;
const pageSize = 30;

// Reject overlapping explicitly configured receipt windows. The read path
// also fails closed if concurrent edits or old imports ever overlap.
async function overlaps(input: DrawResultInput, id?: number) {
  if (!input.receiptStart) return false;
  const end = input.drawDate + "T" + input.drawTime;
  const candidates = await DrawResult.findAll({where: {
    location: input.location, deletedAt: null, receiptStart: {[Op.lt]: end},
    drawDate: {[Op.gte]: input.receiptStart.slice(0, 10)},
    ...(id === undefined ? {} : {id: {[Op.ne]: id}}),
  }, attributes: ["drawDate", "drawTime"]});
  return candidates.some(row => row.drawDate + "T" + row.drawTime > input.receiptStart!);
}

function publicResult(row: DrawResult) {
  return Object.fromEntries(publicFields.map(key => [key, row[key]]));
}

// Read-only public history. It does not expose admin identifiers.
router.get("/", async (req, res) => {
  const location = req.query.location;
  const offset = readResultsOffset(req.query.offset);
  if (!isDrawLocation(location) || offset === null) return res.status(400).json({ message: "Chwazi yon kote ki valab." });
  try {
    const rows = await DrawResult.findAll({
      where: { location, deletedAt: null }, attributes: [...publicFields],
      order: [["drawDate", "DESC"], ["drawTime", "DESC"], ["id", "DESC"]],
      limit: pageSize + 1, offset,
    });
    res.setHeader("Cache-Control", "no-store");
    return res.json({ items: rows.slice(0, pageSize).map(publicResult), hasMore: rows.length > pageSize });
  } catch {
    return res.status(503).json({ message: "Nou pa kapab chaje rezilta yo kounye a." });
  }
});

// Only a current, authenticated administrator may publish a verified result.
// No payouts, winnings, tickets, wallet balances or other game state are changed.
router.post("/", authenticate, adminOnly, async (req, res) => {
  const input = validateDrawResult(req.body);
  if (!input) return res.status(400).json({ message: "Verifye kote, dat, lè ak twa Lò yo (3, 2, 2 chif) ak Loto 4 (4 chif si li disponib)." });
  try {
    if (await overlaps(input)) return res.status(409).json({message:"Peryòd fich sa a kwaze ak yon lòt tiraj. Verifye lè yo."});
    const created = await DrawResult.create({ ...input, createdBy: currentUser(req).id });
    return res.status(201).json(publicResult(created));
  } catch (err) {
    if (err instanceof UniqueConstraintError) {
      return res.status(409).json({ message: "Yon rezilta deja pibliye pou kote, dat ak lè sa a." });
    }
    return res.status(503).json({ message: "Nou pa kapab pibliye rezilta a kounye a." });
  }
});

function resultId(raw: unknown): number | null {
  if (typeof raw !== "string" || !/^[1-9]\d{0,9}$/.test(raw)) return null;
  const id = Number(raw);
  return id <= 2147483647 ? id : null;
}

router.patch("/:id", authenticate, adminOnly, async (req, res) => {
  const id = resultId(req.params.id);
  const input = validateDrawResult(req.body);
  if (!id || !input) return res.status(400).json({ message: "Verifye kote, dat, lè ak twa Lò yo." });
  try {
    if (await overlaps(input, id)) return res.status(409).json({message:"Peryòd fich sa a kwaze ak yon lòt tiraj. Verifye lè yo."});
    const [count, rows] = await DrawResult.update({
      ...input, ...(input.receiptStart === undefined ? {receiptStart: null} : {}), updatedAt: new Date(), updatedBy: currentUser(req).id,
    }, { where: { id, deletedAt: null }, returning: true });
    if (!count) return res.status(404).json({ message: "Rezilta a pa egziste ankò." });
    return res.json(publicResult(rows[0]));
  } catch (err) {
    if (err instanceof UniqueConstraintError) return res.status(409).json({ message: "Yon lòt rezilta deja pibliye pou kote, dat ak lè sa a." });
    return res.status(503).json({ message: "Nou pa kapab modifye rezilta a kounye a." });
  }
});

router.delete("/:id", authenticate, adminOnly, async (req, res) => {
  const id = resultId(req.params.id);
  if (!id) return res.status(400).json({ message: "Rezilta a pa valab." });
  try {
    const [count] = await DrawResult.update({
      deletedAt: new Date(), deletedBy: currentUser(req).id,
    }, { where: { id, deletedAt: null } });
    if (!count) return res.status(404).json({ message: "Rezilta a pa egziste ankò." });
    return res.status(204).send();
  } catch {
    return res.status(503).json({ message: "Nou pa kapab efase rezilta a kounye a." });
  }
});

export default router;
