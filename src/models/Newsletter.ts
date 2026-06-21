/**
 * Newsletter model — email subscribers.
 */
import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';

export interface NewsletterAttributes {
  id?: number;
  email: string;
  active: boolean;
  createdAt?: Date;
}

export class Newsletter extends Model<NewsletterAttributes> implements NewsletterAttributes {
  declare id: number;
  declare email: string;
  declare active: boolean;
  declare createdAt: Date;
}

Newsletter.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    email: { type: DataTypes.STRING(190), allowNull: false, unique: true, validate: { isEmail: true } },
    active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
  },
  { sequelize, modelName: 'Newsletter', tableName: 'newsletter', updatedAt: false }
);

export default Newsletter;
