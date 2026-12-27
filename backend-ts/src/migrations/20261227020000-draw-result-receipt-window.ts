import { DataTypes } from "sequelize";
import type { Migration } from "./types";

// Nullable and additive: old results remain public, but cannot be used to
// match any receipt until their sales window is explicitly confirmed.
const migration: Migration = {
  async up({ context: qi }) {
    await qi.addColumn("draw_results", "receiptStart", {type: DataTypes.STRING(16), allowNull: true});
  },
  async down({ context: qi }) {
    await qi.removeColumn("draw_results", "receiptStart");
  },
};
export default migration;
