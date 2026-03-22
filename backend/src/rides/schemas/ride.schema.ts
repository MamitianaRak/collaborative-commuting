import { Schema } from 'mongoose';

export const RideSchema = new Schema(
  {
    driver: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    departure: { type: String, required: true },
    destination: { type: String, required: true },
    departureLocation: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number] },
    },
    destinationLocation: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number] },
    },
    date: { type: Date, required: true },
    time: { type: String, required: true },
    totalSeats: { type: Number, required: true, min: 1, max: 8 },
    price: { type: Number, required: true, min: 0 },
    description: { type: String, maxlength: 500 },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'completed', 'cancelled'],
      default: 'pending',
    },
    isImmediate: { type: Boolean, default: false },
    expiresAt: { type: Date },
  },
  { timestamps: true },
);

RideSchema.index({ departureLocation: '2dsphere' });
RideSchema.index({ destinationLocation: '2dsphere' });

RideSchema.index({ departure: 'text', destination: 'text' });

RideSchema.index({ date: 1, status: 1 });

RideSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0, partialFilterExpression: { isImmediate: true, status: 'pending' } },
);
