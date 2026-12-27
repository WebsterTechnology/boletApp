import { Router } from "express";
import { UniqueConstraintError } from "sequelize";
import { DrawResult } from "../models";
import { authenticate, currentUser } from "../middleware/authenticate";
import { adminOnly } from "../middleware/adminOnly";
import { isDrawLocation, readResultsOffset, validateDrawResult } from "../utils/drawResults";

const router = Router();
const publicFields = ["id", "location", "drawDate", "drawTime", "firstLo", "secondLo", "thirdLo"] as const;
const pageSize = 30;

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
      where: { location }, attributes: [...publicFields],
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
  if (!input) return res.status(400).json({ message: "Verifye kote, dat, lè ak twa Lò yo (3, 2, 2 chif)." });
  try {
    const created = await DrawResult.create({ ...input, createdBy: currentUser(req).id });
    return res.status(201).json(publicResult(created));
  } catch (err) {
    if (err instanceof UniqueConstraintError) {
      return res.status(409).json({ message: "Yon rezilta deja pibliye pou kote, dat ak lè sa a." });
    }
    return res.status(503).json({ message: "Nou pa kapab pibliye rezilta a kounye a." });
  }
});

export default router;
