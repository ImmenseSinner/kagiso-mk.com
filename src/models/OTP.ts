/**
 * OTP model — 6-digit verification codes (stored hashed).
 */
import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';

export interface OTPAttributes {
  id?: number;
  userId: number;
  code: string; // sha256 hash
  expiresAt: Date;
  isUsed: boolean;
  createdAt?: Date;
}

export class OTP extends Model<OTPAttributes> implements OTPAttributes {
  declare id: number;
  declare userId: number;
  declare code: string;
  declare expiresAt: Date;
  declare isUsed: boolean;
  declare createdAt: Date;
}

OTP.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    userId: { type: DataTypes.INTEGER, allowNull: false, field: 'user_id' },
    code: { type: DataTypes.STRING(128), allowNull: false },
    expiresAt: { type: DataTypes.DATE, allowNull: false, field: 'expires_at' },
    isUsed: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'is_used' },
  },
  { sequelize, modelName: 'OTP', tableName: 'otps', updatedAt: false }
);

export default OTP;
