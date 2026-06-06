import api from "../../../shared/config/api.config";
import type { Ride, UserRidesResponse } from "../types/ride.types";
import type {
  CreateRideFormData,
  SearchParams,
} from "../zod-schemas/ride.schemas";

export const rideService = {
  // Rechercher des trajets
  searchRides: async (params: SearchParams): Promise<Ride[]> => {
    const response = await api.get<{ data: Ride[]; meta: unknown }>(
      "/rides/search",
      { params },
    );
    return response.data.data;
  },

  // Récupérer tous les trajets
  getAllRides: async (): Promise<Ride[]> => {
    const response = await api.get<{ data: Ride[]; meta: unknown }>("/rides");
    return response.data.data;
  },

  // Récupérer un trajet par ID
  getRideById: async (id: string): Promise<Ride> => {
    const response = await api.get(`/rides/${id}`);
    return response.data;
  },

  // Créer un nouveau trajet
  createRide: async (rideData: CreateRideFormData): Promise<Ride> => {
    const response = await api.post("/rides", rideData);
    return response.data;
  },

  // Mettre à jour un trajet
  updateRide: async (
    id: string,
    rideData: Partial<CreateRideFormData>,
  ): Promise<Ride> => {
    const response = await api.put(`/rides/${id}`, rideData);
    return response.data;
  },

  // Supprimer un trajet
  deleteRide: async (id: string): Promise<void> => {
    const response = await api.delete(`/rides/${id}`);
    return response.data;
  },

  // Réserver une place
  bookRide: async (rideId: string, seats: number): Promise<void> => {
    const response = await api.post(`/rides/${rideId}/book`, { seats });
    return response.data;
  },

  // Annuler une réservation
  cancelBooking: async (rideId: string): Promise<void> => {
    const response = await api.delete(`/rides/${rideId}/book`);
    return response.data;
  },

  // Récupérer les trajets d'un utilisateur
  getUserRides: async (userId: string): Promise<UserRidesResponse> => {
    const response = await api.get(`/users/${userId}/rides`);
    return response.data;
  },

  // Récupérer les passagers confirmés d'un trajet
  getPassengers: async (
    rideId: string,
  ): Promise<Array<{ _id: string; firstName: string; lastName: string; photo?: string }>> => {
    const response = await api.get(`/rides/${rideId}/passengers`);
    return response.data;
  },
};
