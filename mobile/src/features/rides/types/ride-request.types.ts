import type { User } from "../../auth/types/auth.types";
import type { Ride } from "./ride.types";

export type RideRequestStatus = "pending" | "proposed" | "accepted" | "expired" | "cancelled";

export interface RideRequest {
  _id: string;
  passenger: string | Pick<User, "_id" | "firstName" | "lastName" | "photo">;
  departure: string;
  destination: string;
  pickupLocation: {
    type: string;
    coordinates: [number, number];
  };
  destinationLocation?: {
    type: string;
    coordinates: [number, number];
  };
  seats: number;
  maxPrice?: number;
  status: RideRequestStatus;
  proposedBy?: Pick<User, "_id" | "firstName" | "lastName" | "photo" | "phone">;
  proposedPrice?: number;
  proposedSeats?: number;
  acceptedBy?: Pick<User, "_id" | "firstName" | "lastName" | "photo" | "phone">;
  ride?: string | Ride;
  booking?: string;
  expiresAt: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateRideRequestPayload {
  departure: string;
  destination: string;
  pickupCoordinates: [number, number];
  destinationCoordinates?: [number, number];
  seats?: number;
  maxPrice?: number;
}
