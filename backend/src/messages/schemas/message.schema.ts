import { Schema } from 'mongoose';

export const MessageSchema = new Schema(
  {
    sender: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    receiver: { type: Schema.Types.ObjectId, ref: 'User' },
    ride: { type: Schema.Types.ObjectId, ref: 'Ride' },
    content: { type: String, required: true, trim: true, maxlength: 2000 },
    type: {
      type: String,
      enum: ['text', 'system'],
      default: 'text',
    },
    isRead: { type: Boolean, default: false },
    readAt: { type: Date },
  },
  { timestamps: true },
);

MessageSchema.index({ sender: 1, receiver: 1, createdAt: -1 });
MessageSchema.index({ receiver: 1, isRead: 1, createdAt: -1 });
MessageSchema.index({ ride: 1, createdAt: -1 });
