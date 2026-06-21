/**
 * Service model — the catalogue (pricing, categories, course flag).
 */
import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';

export interface ServiceAttributes {
  id?: number;
  slug: string;
  name: string;
  category: string;
  description: string;
  price: number;
  unit: string;
  isCourse: boolean;
  active: boolean;
  displayOrder: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export class Service extends Model<ServiceAttributes> implements ServiceAttributes {
  declare id: number;
  declare slug: string;
  declare name: string;
  declare category: string;
  declare description: string;
  declare price: number;
  declare unit: string;
  declare isCourse: boolean;
  declare active: boolean;
  declare displayOrder: number;
  declare createdAt: Date;
  declare updatedAt: Date;
}

Service.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    slug: { type: DataTypes.STRING(120), allowNull: false, unique: true },
    name: { type: DataTypes.STRING(200), allowNull: false },
    category: { type: DataTypes.STRING(80), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    price: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
    unit: { type: DataTypes.STRING(40), allowNull: false, defaultValue: 'each' },
    isCourse: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'is_course' },
    active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    displayOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: 'display_order' },
  },
  { sequelize, modelName: 'Service', tableName: 'services' }
);

export default Service;
