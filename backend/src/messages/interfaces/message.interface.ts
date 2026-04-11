import { Document } from 'mongoose';

export interface MessageDocument extends Document {
  sender: string;
  receiver?: string;
  ride?: string;
  content: string;
  type: 'text' | 'system';
  isRead: boolean;
  readAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}
