import { Schema } from 'mongoose';

export const BookingSchema = new Schema(
  {
    ride: { type: Schema.Types.ObjectId, ref: 'Ride', required: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    seats: { type: Number, required: true, min: 1 },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'cancelled'],
      default: 'confirmed',
    },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'paid', 'failed'],
      default: 'unpaid',
    },
    stripeSessionId: {
      type: String,
      default: null,
    },
  },
  { timestamps: true },
);

BookingSchema.index({ ride: 1, user: 1 }, { unique: true });

BookingSchema.index({ user: 1, status: 1 });
