/**
 * ChatMessage model — messages in the enquiry live chat.
 */
import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database';

export enum ChatSender {
  CUSTOMER = 'customer',
  AI = 'ai',
  AGENT = 'agent',
}

export interface ChatMessageAttributes {
  id?: number;
  userId?: number | null;
  sessionId: string;
  sender: ChatSender;
  message: string;
  ticketNumber?: string | null;
  createdAt?: Date;
}

export class ChatMessage extends Model<ChatMessageAttributes> implements ChatMessageAttributes {
  declare id: number;
  declare userId?: number | null;
  declare sessionId: string;
  declare sender: ChatSender;
  declare message: string;
  declare ticketNumber?: string | null;
  declare createdAt: Date;
}

ChatMessage.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    userId: { type: DataTypes.INTEGER, field: 'user_id' },
    sessionId: { type: DataTypes.STRING(64), allowNull: false, field: 'session_id' },
    sender: {
      type: DataTypes.ENUM(...Object.values(ChatSender)),
      allowNull: false,
    },
    message: { type: DataTypes.TEXT, allowNull: false },
    ticketNumber: { type: DataTypes.STRING(20), field: 'ticket_number' },
  },
  { sequelize, modelName: 'ChatMessage', tableName: 'chat_messages', updatedAt: false }
);

export default ChatMessage;
