/**
 * OrderTracking model — status history for order progress.
 */
import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';
import { OrderStatus } from './Order';

export interface OrderTrackingAttributes {
  id?: number;
  orderId: number;
  status: OrderStatus;
  note?: string | null;
  createdAt?: Date;
}

export class OrderTracking extends Model<OrderTrackingAttributes> implements OrderTrackingAttributes {
  declare id: number;
  declare orderId: number;
  declare status: OrderStatus;
  declare note?: string | null;
  declare createdAt: Date;
}

OrderTracking.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    orderId: { type: DataTypes.INTEGER, allowNull: false, field: 'order_id' },
    status: {
      type: DataTypes.ENUM(...Object.values(OrderStatus)),
      allowNull: false,
    },
    note: { type: DataTypes.TEXT },
  },
  { sequelize, modelName: 'OrderTracking', tableName: 'order_tracking', updatedAt: false }
);

export default OrderTracking;
