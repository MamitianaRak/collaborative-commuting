import apiClient from "../../../shared/config/api.config";
import type {
  RideRequest,
  CreateRideRequestPayload,
} from "../types/ride-request.types";

class RideRequestService {

  async create(payload: CreateRideRequestPayload): Promise<RideRequest> {
    const { data } = await apiClient.post<RideRequest>(
      "/ride-requests",
      payload
    );
    return data;
  }

  async getStatus(requestId: string): Promise<RideRequest> {
    const { data } = await apiClient.get<RideRequest>(
      `/ride-requests/${requestId}`
    );
    return data;
  }

  async getNearby(
    lat: number,
    lng: number,
    radius = 10
  ): Promise<RideRequest[]> {
    const { data } = await apiClient.get<RideRequest[]>(
      "/ride-requests/nearby",
      { params: { lat, lng, radius } }
    );
    return data;
  }

  async propose(requestId: string, price: number, seats: number): Promise<RideRequest> {
    const { data } = await apiClient.patch<RideRequest>(
      `/ride-requests/${requestId}/propose`,
      { price, seats }
    );
    return data;
  }

  async confirm(requestId: string): Promise<RideRequest> {
    const { data } = await apiClient.patch<RideRequest>(
      `/ride-requests/${requestId}/confirm`
    );
    return data;
  }

  async reject(requestId: string): Promise<RideRequest> {
    const { data } = await apiClient.patch<RideRequest>(
      `/ride-requests/${requestId}/reject`
    );
    return data;
  }

  async cancel(requestId: string): Promise<{ message: string }> {
    const { data } = await apiClient.delete<{ message: string }>(
      `/ride-requests/${requestId}`
    );
    return data;
  }
}

export const rideRequestService = new RideRequestService();
