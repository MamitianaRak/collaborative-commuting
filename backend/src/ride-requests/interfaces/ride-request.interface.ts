import { Document, Types } from 'mongoose';

export interface RideRequestDocument extends Document {
  passenger: Types.ObjectId;
  departure: string;
  destination: string;
  pickupLocation: {
    type: string;
    coordinates: number[];
  };
  destinationLocation?: {
    type: string;
    coordinates: number[];
  };
  seats: number;
  maxPrice?: number;
  status: 'pending' | 'proposed' | 'accepted' | 'expired' | 'cancelled';
  proposedBy?: Types.ObjectId;
  proposedPrice?: number;
  proposedSeats?: number;
  acceptedBy?: Types.ObjectId;
  ride?: Types.ObjectId;
  booking?: Types.ObjectId;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}
