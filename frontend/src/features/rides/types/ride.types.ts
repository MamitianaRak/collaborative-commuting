import type { User } from "../../users/types/user.types";

export interface Ride {
  _id: string;
  departure: string;
  destination: string;
  departureCoordinates?: number[];
  destinationCoordinates?: number[];
  date: string;
  time: string;
  availableSeats: number;
  totalSeats?: number;
  price: number;
  description?: string;
  isImmediate?: boolean;
  status: "active" | "full" | "completed" | "cancelled";
  driver?: Pick<User, "_id" | "firstName" | "lastName" | "rating">;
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
