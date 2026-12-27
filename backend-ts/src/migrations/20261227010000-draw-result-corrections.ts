import { DataTypes } from "sequelize";
import type { Migration } from "./types";

// Keep deleted history for administration/audit, but exclude it from public
// results. An administrator may subsequently publish a corrected active row
// for the same location and draw time. No financial data is affected.
const migration: Migration = {
  async up({ context: qi }) {
    await qi.sequelize.transaction(async transaction => {
      await qi.addColumn("draw_results", "updatedAt", { type: DataTypes.DATE, allowNull: true }, { transaction });
      await qi.addColumn("draw_results", "updatedBy", { type: DataTypes.INTEGER, allowNull: true }, { transaction });
      await qi.addColumn("draw_results", "deletedAt", { type: DataTypes.DATE, allowNull: true }, { transaction });
      await qi.addColumn("draw_results", "deletedBy", { type: DataTypes.INTEGER, allowNull: true }, { transaction });
      await qi.removeConstraint("draw_results", "draw_results_location_date_time_unique", { transaction });
      await qi.addIndex("draw_results", ["location","drawDate","drawTime"], {
        name: "draw_results_location_date_time_unique", unique: true, where: { deletedAt: null }, transaction,
      });
    });
  },
  async down({ context: qi }) {
    await qi.sequelize.transaction(async transaction => {
      await qi.removeIndex("draw_results", "draw_results_location_date_time_unique", { transaction });
      // If multiple historical records exist, this rollback fails atomically
      // rather than discarding any history.
      await qi.addConstraint("draw_results", {
        fields:["location","drawDate","drawTime"],type:"unique",name:"draw_results_location_date_time_unique",transaction,
      });
      for(const column of ["deletedBy","deletedAt","updatedBy","updatedAt"])await qi.removeColumn("draw_results",column,{transaction});
    });
  },
};
export default migration;
