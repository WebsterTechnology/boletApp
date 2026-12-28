import { DataTypes } from "sequelize";
import type { Migration } from "./types";

// Loto 4 is its own verified result, not a combination of the Bòlèt prizes.
// Historical entries remain unset; no results are manufactured by migration.
const migration: Migration = {
  async up({ context: qi }) {
    await qi.addColumn("draw_results", "loto4", {type: DataTypes.STRING(4), allowNull: true});
  },
  async down({ context: qi }) {
    await qi.removeColumn("draw_results", "loto4");
  },
};
export default migration;
