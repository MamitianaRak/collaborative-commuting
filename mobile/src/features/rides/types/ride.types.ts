import type { User } from "../../auth/types/auth.types";

export type RideStatus = "active" | "full" | "completed" | "cancelled";
export type BookingStatus = "pending" | "confirmed" | "cancelled";
export type PaymentStatus = "unpaid" | "paid" | "failed";

export interface Booking {
  _id: string;
  ride: string | Ride;
  user: string | User;
  seats: number;
  status: BookingStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface Ride {
  _id: string;
  departure: string;
  destination: string;
  departureCoordinates?: [number, number];
  destinationCoordinates?: [number, number];
  departureLocation?: {
    type: string;
    coordinates: [number, number];
  };
  destinationLocation?: {
    type: string;
    coordinates: [number, number];
  };
  date: string;
  time: string;
  availableSeats: number;
  totalSeats?: number;
  price: number;
  description?: string;
  isImmediate?: boolean;
  status: RideStatus;
  driver?: Pick<
    User,
    "_id" | "firstName" | "lastName" | "rating" | "photo" | "ratingCount"
  >;
  bookings?: Booking[];
  createdAt?: string;
  updatedAt?: string;
}

export interface UserRidesResponse {
  ridesAsDriver: Ride[];
  ridesAsPassenger: Ride[];
}

export interface BookingDriver {
  _id: string;
  firstName: string;
  lastName: string;
  rating: number;
  ratingCount: number;
  photo?: string;
}

export interface PopulatedRide {
  _id: string;
  departure: string;
  destination: string;
  date: string;
  time: string;
  price: number;
  driver: BookingDriver;
}

export interface PopulatedBooking {
  _id: string;
  ride: PopulatedRide;
  seats: number;
  status: BookingStatus;
  paymentStatus?: PaymentStatus;
  stripeSessionId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserBookingsResponse {
  asPassenger: PopulatedBooking[];
  asDriver: {
    _id: string;
    ride: Pick<PopulatedRide, "_id" | "departure" | "destination" | "date" | "price">;
    user: BookingDriver;
    seats: number;
    status: BookingStatus;
    createdAt?: string;
  }[];
}

export interface BookingWithRide {
  _id: string;
  status: 'pending' | 'confirmed' | 'cancelled';
  seats: number;
  ride: {
    _id: string;
    departure: string;
    destination: string;
    destinationLocation?: { type: string; coordinates: [number, number] };
    driver: { _id: string; firstName: string; lastName: string; photo?: string } | string;
    status: string;
  };
}
