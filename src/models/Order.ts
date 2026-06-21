/**
 * Order model — a purchase (with line items stored as JSON, PayPal fields,
 * proof-of-purchase flags, and certificate verification fields for courses).
 */
import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';

export enum OrderStatus {
  PENDING = 'pending',
  PAID = 'paid',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
  REFUNDED = 'refunded',
}

export interface OrderItem {
  serviceId: number;
  name: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  isCourse: boolean;
}

export interface OrderAttributes {
  id?: number;
  orderNumber: string;
  userId: number;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  total: number;
  currency: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  paypalOrderId?: string | null;
  paypalCaptureId?: string | null;
  paypalVerified?: boolean;
  proofEmailed?: boolean;
  proofSmsSent?: boolean;
  certificateNumber?: string | null;
  certificateCode?: string | null;
  paidAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export class Order extends Model<OrderAttributes> implements OrderAttributes {
  declare id: number;
  declare orderNumber: string;
  declare userId: number;
  declare status: OrderStatus;
  declare items: OrderItem[];
  declare subtotal: number;
  declare total: number;
  declare currency: string;
  declare customerName: string;
  declare customerEmail: string;
  declare customerPhone: string;
  declare paypalOrderId?: string | null;
  declare paypalCaptureId?: string | null;
  declare paypalVerified: boolean;
  declare proofEmailed: boolean;
  declare proofSmsSent: boolean;
  declare certificateNumber?: string | null;
  declare certificateCode?: string | null;
  declare paidAt?: Date | null;
  declare createdAt: Date;
  declare updatedAt: Date;
}

Order.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    orderNumber: { type: DataTypes.STRING(20), allowNull: false, unique: true, field: 'order_number' },
    userId: { type: DataTypes.INTEGER, allowNull: false, field: 'user_id' },
    status: {
      type: DataTypes.ENUM(...Object.values(OrderStatus)),
      allowNull: false,
      defaultValue: OrderStatus.PENDING,
    },
    items: {
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: [],
      // Guarantee a parsed array regardless of how the driver returns JSON.
      get() {
        const raw = this.getDataValue('items');
        if (Array.isArray(raw)) return raw;
        if (typeof raw === 'string') {
          try { const parsed = JSON.parse(raw); return Array.isArray(parsed) ? parsed : []; } catch { return []; }
        }
        return raw || [];
      },
    },
    subtotal: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
    total: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
    currency: { type: DataTypes.STRING(8), allowNull: false, defaultValue: 'ZAR' },
    customerName: { type: DataTypes.STRING(150), field: 'customer_name' },
    customerEmail: { type: DataTypes.STRING(190), field: 'customer_email' },
    customerPhone: { type: DataTypes.STRING(30), field: 'customer_phone' },
    paypalOrderId: { type: DataTypes.STRING(64), field: 'paypal_order_id' },
    paypalCaptureId: { type: DataTypes.STRING(64), field: 'paypal_capture_id' },
    paypalVerified: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'paypal_verified' },
    proofEmailed: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'proof_emailed' },
    proofSmsSent: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'proof_sms_sent' },
    certificateNumber: { type: DataTypes.STRING(40), field: 'certificate_number' },
    certificateCode: { type: DataTypes.STRING(64), field: 'certificate_code' },
    paidAt: { type: DataTypes.DATE, field: 'paid_at' },
  },
  { sequelize, modelName: 'Order', tableName: 'orders' }
);

export default Order;
