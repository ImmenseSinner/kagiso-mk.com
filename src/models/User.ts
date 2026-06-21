/**
 * User model — customers and students (and admins).
 */
import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';

export enum UserRole {
  CUSTOMER = 'customer',
  ADMIN = 'admin',
}

export interface UserAttributes {
  id?: number;
  fullName: string;
  email: string;
  phone: string;
  passwordHash: string;
  role: UserRole;
  isVerified: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export class User extends Model<UserAttributes> implements UserAttributes {
  declare id: number;
  declare fullName: string;
  declare email: string;
  declare phone: string;
  declare passwordHash: string;
  declare role: UserRole;
  declare isVerified: boolean;
  declare createdAt: Date;
  declare updatedAt: Date;
}

User.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    fullName: { type: DataTypes.STRING(150), allowNull: false, field: 'full_name' },
    email: { type: DataTypes.STRING(190), allowNull: false, unique: true, validate: { isEmail: true } },
    phone: { type: DataTypes.STRING(30), allowNull: false },
    passwordHash: { type: DataTypes.STRING(255), allowNull: false, field: 'password_hash' },
    role: {
      type: DataTypes.ENUM(UserRole.CUSTOMER, UserRole.ADMIN),
      allowNull: false,
      defaultValue: UserRole.CUSTOMER,
    },
    isVerified: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'is_verified' },
  },
  { sequelize, modelName: 'User', tableName: 'users' }
);

export default User;
