/**
 * Model registry — imports all models and defines associations.
 */
import { sequelize } from '../config/database';
import { User } from './User';
import { OTP } from './OTP';
import { Service } from './Service';
import { Order } from './Order';
import { Appointment } from './Appointment';
import { ChatMessage } from './ChatMessage';
import { OrderTracking } from './OrderTracking';
import { Newsletter } from './Newsletter';

// ── Associations ────────────────────────────────────────────
User.hasMany(OTP, { foreignKey: 'userId', as: 'otps' });
OTP.belongsTo(User, { foreignKey: 'userId', as: 'user' });

User.hasMany(Order, { foreignKey: 'userId', as: 'orders' });
Order.belongsTo(User, { foreignKey: 'userId', as: 'user' });

Order.hasMany(OrderTracking, { foreignKey: 'orderId', as: 'tracking' });
OrderTracking.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });

User.hasMany(Appointment, { foreignKey: 'userId', as: 'appointments' });
Appointment.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Appointment.belongsTo(Service, { foreignKey: 'serviceId', as: 'service' });

Service.hasMany(Appointment, { foreignKey: 'serviceId', as: 'appointments' });

User.hasMany(ChatMessage, { foreignKey: 'userId', as: 'messages' });
ChatMessage.belongsTo(User, { foreignKey: 'userId', as: 'user' });

export {
  sequelize,
  User,
  OTP,
  Service,
  Order,
  Appointment,
  ChatMessage,
  OrderTracking,
  Newsletter,
};

// Re-export enums / interfaces used across controllers
export { UserRole } from './User';
export { OrderStatus, OrderItem } from './Order';
export { AppointmentStatus } from './Appointment';
export { ChatSender } from './ChatMessage';
