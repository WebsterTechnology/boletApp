import { DataTypes } from "sequelize";
import type { Migration } from "./types";

// Add only the independent result-history table. No existing tables or game
// settlement state are modified by this migration.
const migration: Migration = {
  async up({ context: qi }) {
    await qi.sequelize.transaction(async transaction => {
      await qi.createTable("draw_results", {
        id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
        location: { type: DataTypes.STRING(16), allowNull: false },
        drawDate: { type: DataTypes.DATEONLY, allowNull: false },
        drawTime: { type: DataTypes.STRING(5), allowNull: false },
        firstLo: { type: DataTypes.STRING(3), allowNull: false },
        secondLo: { type: DataTypes.STRING(2), allowNull: false },
        thirdLo: { type: DataTypes.STRING(2), allowNull: false },
        createdBy: { type: DataTypes.INTEGER, allowNull: false },
        createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
      }, { transaction });
      await qi.addConstraint("draw_results", {
        fields: ["location", "drawDate", "drawTime"], type: "unique",
        name: "draw_results_location_date_time_unique", transaction,
      });
      await qi.sequelize.query(`ALTER TABLE "draw_results" ADD CONSTRAINT "draw_results_valid_values"
        CHECK ("location" IN ('New York', 'Florida', 'Georgia')
          AND "drawTime" ~ '^(0[0-9]|1[0-9]|2[0-3]):[0-5][0-9]$'
          AND "firstLo" ~ '^[0-9]{3}$' AND "secondLo" ~ '^[0-9]{2}$'
          AND "thirdLo" ~ '^[0-9]{2}$')`, { transaction });
    });
  },
  async down({ context: qi }) {
    await qi.dropTable("draw_results");
  },
};
export default migration;
