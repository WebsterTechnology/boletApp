import { CreationOptional, DataTypes, InferAttributes, InferCreationAttributes, Model, Sequelize } from "sequelize";
import { DRAW_LOCATIONS, type DrawLocation } from "../utils/drawResults";

export class DrawResult extends Model<InferAttributes<DrawResult>, InferCreationAttributes<DrawResult>> {
  declare id: CreationOptional<number>;
  declare location: DrawLocation;
  declare drawDate: string;
  declare drawTime: string;
  declare firstLo: string;
  declare secondLo: string;
  declare thirdLo: string;
  declare loto4: CreationOptional<string | null>;
  declare receiptStart: CreationOptional<string | null>;
  declare createdBy: number;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date | null>;
  declare updatedBy: CreationOptional<number | null>;
  declare deletedAt: CreationOptional<Date | null>;
  declare deletedBy: CreationOptional<number | null>;
}

export function initDrawResult(sequelize: Sequelize) {
  DrawResult.init({
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    location: { type: DataTypes.STRING(16), allowNull: false, validate: { isIn: [[...DRAW_LOCATIONS]] } },
    drawDate: { type: DataTypes.DATEONLY, allowNull: false },
    drawTime: { type: DataTypes.STRING(5), allowNull: false, validate: { is: /^(?:[01]\d|2[0-3]):[0-5]\d$/ } },
    firstLo: { type: DataTypes.STRING(3), allowNull: false, validate: { is: /^\d{3}$/ } },
    secondLo: { type: DataTypes.STRING(2), allowNull: false, validate: { is: /^\d{2}$/ } },
    thirdLo: { type: DataTypes.STRING(2), allowNull: false, validate: { is: /^\d{2}$/ } },
    loto4: { type: DataTypes.STRING(4), allowNull: true, validate: { is: /^\d{4}$/ } },
    receiptStart: { type: DataTypes.STRING(16), allowNull: true },
    createdBy: { type: DataTypes.INTEGER, allowNull: false },
    createdAt: { type: DataTypes.DATE, allowNull: false },
    updatedAt: { type: DataTypes.DATE, allowNull: true },
    updatedBy: { type: DataTypes.INTEGER, allowNull: true },
    deletedAt: { type: DataTypes.DATE, allowNull: true },
    deletedBy: { type: DataTypes.INTEGER, allowNull: true },
  }, {
    sequelize, modelName: "DrawResult", tableName: "draw_results", timestamps: true, updatedAt: false,
    indexes: [{ name: "draw_results_location_date_time_unique", unique: true, fields: ["location", "drawDate", "drawTime"], where: { deletedAt: null } }],
  });
}
