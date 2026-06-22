import { Schema } from 'mongoose';

export const RideSubscriptionSchema = new Schema(
  {
    driver: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    departure: { type: String, required: true },
    destination: { type: String, required: true },
    departureLocation: {
      type: { type: String, enum: ['Point'] },
      coordinates: { type: [Number] },
    },
    destinationLocation: {
      type: { type: String, enum: ['Point'] },
      coordinates: { type: [Number] },
    },
    daysOfWeek: { type: [Number], required: true },
    time: { type: String, required: true },
    totalSeats: { type: Number, required: true, min: 1, max: 8 },
    price: { type: Number, required: true, min: 0 },
    description: { type: String, maxlength: 500 },
    approvalMode: {
      type: String,
      enum: ['automatic', 'manual'],
      default: 'automatic',
    },
    active: { type: Boolean, default: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date },
  },
  { timestamps: true },
);

RideSubscriptionSchema.index({ driver: 1, active: 1 });
