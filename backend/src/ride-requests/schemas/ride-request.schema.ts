import { Schema } from 'mongoose';

export const RideRequestSchema = new Schema(
  {
    passenger: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    departure: { type: String, required: true },
    destination: { type: String, required: true },
    pickupLocation: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true },
    },
    destinationLocation: {
      type: { type: String, enum: ['Point'] },
      coordinates: { type: [Number] },
    },
    seats: { type: Number, required: true, min: 1, max: 8, default: 1 },
    maxPrice: { type: Number, min: 0 },
    status: {
      type: String,
      enum: ['pending', 'proposed', 'accepted', 'expired', 'cancelled'],
      default: 'pending',
    },
    proposedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    proposedPrice: { type: Number, min: 0 },
    proposedSeats: { type: Number, min: 1, max: 8 },
    acceptedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    ride: { type: Schema.Types.ObjectId, ref: 'Ride' },
    booking: { type: Schema.Types.ObjectId, ref: 'Booking' },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);

RideRequestSchema.index({ pickupLocation: '2dsphere' });

// Auto-remove pending requests once they pass expiresAt
RideRequestSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0, partialFilterExpression: { status: 'pending' } },
);

RideRequestSchema.index({ passenger: 1, status: 1 });
