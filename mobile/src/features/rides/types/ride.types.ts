import type { User } from "../../auth/types/auth.types";

export type RideStatus = "active" | "full" | "completed" | "cancelled";
export type BookingStatus = "pending" | "confirmed" | "cancelled";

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
  date: string;
  time: string;
  availableSeats: number;
  totalSeats?: number;
  price: number;
  description?: string;
  isImmediate?: boolean;
  status: RideStatus;
  driver?: Pick<User, "_id" | "firstName" | "lastName" | "rating">;
  bookings?: Booking[];
  createdAt?: string;
  updatedAt?: string;
}

export interface UserRidesResponse {
  ridesAsDriver: Ride[];
  ridesAsPassenger: Ride[];
}
