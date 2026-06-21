/**
 * Appointment model — booking with a unique 10-digit code.
 */
import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';

export enum AppointmentStatus {
  REQUESTED = 'requested',
  CONFIRMED = 'confirmed',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export interface AppointmentAttributes {
  id?: number;
  bookingCode: string; // unique 10-digit code
  userId?: number | null;
  fullName: string;
  email: string;
  phone: string;
  serviceId?: number | null;
  serviceName?: string | null;
  preferredDate: string;
  preferredTime: string;
  location: string;
  notes?: string | null;
  status: AppointmentStatus;
  createdAt?: Date;
  updatedAt?: Date;
}

export class Appointment extends Model<AppointmentAttributes> implements AppointmentAttributes {
  declare id: number;
  declare bookingCode: string;
  declare userId?: number | null;
  declare fullName: string;
  declare email: string;
  declare phone: string;
  declare serviceId?: number | null;
  declare serviceName?: string | null;
  declare preferredDate: string;
  declare preferredTime: string;
  declare location: string;
  declare notes?: string | null;
  declare status: AppointmentStatus;
  declare createdAt: Date;
  declare updatedAt: Date;
}

Appointment.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    bookingCode: { type: DataTypes.STRING(10), allowNull: false, unique: true, field: 'booking_code' },
    userId: { type: DataTypes.INTEGER, field: 'user_id' },
    fullName: { type: DataTypes.STRING(150), allowNull: false, field: 'full_name' },
    email: { type: DataTypes.STRING(190), allowNull: false, validate: { isEmail: true } },
    phone: { type: DataTypes.STRING(30), allowNull: false },
    serviceId: { type: DataTypes.INTEGER, field: 'service_id' },
    serviceName: { type: DataTypes.STRING(200), field: 'service_name' },
    preferredDate: { type: DataTypes.DATEONLY, allowNull: false, field: 'preferred_date' },
    preferredTime: { type: DataTypes.STRING(8), allowNull: false, field: 'preferred_time' },
    location: { type: DataTypes.STRING(120), allowNull: false, defaultValue: 'On-site or Online' },
    notes: { type: DataTypes.TEXT },
    status: {
      type: DataTypes.ENUM(...Object.values(AppointmentStatus)),
      allowNull: false,
      defaultValue: AppointmentStatus.REQUESTED,
    },
  },
  { sequelize, modelName: 'Appointment', tableName: 'appointments' }
);

export default Appointment;
