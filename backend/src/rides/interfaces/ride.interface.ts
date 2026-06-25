import { Document, Types } from 'mongoose';

export interface RideDocument extends Document {
  driver: Types.ObjectId;
  departure: string;
  destination: string;
  departureLocation?: {
    type: string;
    coordinates: number[];
  };
  destinationLocation?: {
    type: string;
    coordinates: number[];
  };
  date: Date;
  time: string;
  totalSeats: number;
  price: number;
  description?: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  isImmediate: boolean;
  expiresAt?: Date;
  subscription?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface RideSubscriptionDocument extends Document {
  driver: Types.ObjectId;
  departure: string;
  destination: string;
  departureLocation?: {
    type: string;
    coordinates: number[];
  };
  destinationLocation?: {
    type: string;
    coordinates: number[];
  };
  daysOfWeek: number[];
  time: string;
  totalSeats: number;
  price: number;
  description?: string;
  approvalMode: 'automatic' | 'manual';
  active: boolean;
  startDate: Date;
  endDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface BookingDocument extends Document {
  ride: Types.ObjectId;
  user: Types.ObjectId & { toObject(): Record<string, unknown> };
  seats: number;
  status: 'pending' | 'confirmed' | 'cancelled';
  paymentStatus: 'unpaid' | 'paid' | 'failed';
  createdAt: Date;
  updatedAt: Date;
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
}

export interface PaginatedResult<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
