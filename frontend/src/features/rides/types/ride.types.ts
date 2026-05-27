import type { User } from "../../users/types/user.types";

export interface Ride {
  _id: string;
  departure: string;
  destination: string;
  departureCoordinates?: number[];
  destinationCoordinates?: number[];
  departureLocation?: {
    type: string;
    coordinates: number[];
  };
  destinationLocation?: {
    type: string;
    coordinates: number[];
  };
  date: string;
  time: string;
  availableSeats: number;
  totalSeats?: number;
  price: number;
  description?: string;
  isImmediate?: boolean;
  status: "active" | "full" | "completed" | "cancelled";
  driver?: Pick<
    User,
    "_id" | "firstName" | "lastName" | "rating" | "photo" | "ratingCount"
  >;
  bookings?: Booking[];
}

export interface Booking {
  _id: string;
  ride: string | Ride;
  user: string | User;
  seats: number;
  status: "pending" | "confirmed" | "cancelled";
}

export interface UserRidesResponse {
  ridesAsDriver: Ride[];
  ridesAsPassenger: Ride[];
}

export type BookingStatus = "pending" | "confirmed" | "cancelled";

export interface PopulatedBookingDriver {
  _id: string;
  firstName: string;
  lastName: string;
  rating: number;
  ratingCount: number;
  photo?: string;
}

export interface PopulatedBookingRide {
  _id: string;
  departure: string;
  destination: string;
  date: string;
  time: string;
  price: number;
  driver: PopulatedBookingDriver;
}

export type PaymentStatus = "unpaid" | "paid" | "failed";

export interface PopulatedBooking {
  _id: string;
  ride: PopulatedBookingRide;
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
    ride: Pick<PopulatedBookingRide, "_id" | "departure" | "destination" | "date" | "price">;
    user: PopulatedBookingDriver;
    seats: number;
    status: BookingStatus;
    createdAt?: string;
  }[];
}
