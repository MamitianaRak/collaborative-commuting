import { beforeEach, describe, expect, it, vi } from "vitest";

const { apiClientMock } = vi.hoisted(() => ({
  apiClientMock: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock("../../../shared/config/api.config", () => ({
  default: apiClientMock,
  API_CONFIG: {
    BASE_URL: "http://localhost:5000/api",
    TIMEOUT: 10000,
  },
}));

vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: vi.fn(),
    setItem: vi.fn(),
    multiRemove: vi.fn(),
  },
}));

import { rideRequestService } from "./rideRequest.service";
import type { RideRequest } from "../types/ride-request.types";

const mockPendingRequest: RideRequest = {
  _id: "req-1",
  passenger: { _id: "p-1", firstName: "Marie", lastName: "Rakoto" },
  departure: "Gare routière",
  destination: "Aéroport",
  pickupLocation: { type: "Point", coordinates: [47.5361, -18.8792] },
  seats: 1,
  status: "pending",
  expiresAt: new Date(Date.now() + 600000).toISOString(),
};

describe("rideRequestService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates a ride request and returns pending request", async () => {
    apiClientMock.post.mockResolvedValue({ data: mockPendingRequest });

    const payload = {
      departure: "Gare routière",
      destination: "Aéroport",
      pickupCoordinates: [47.5361, -18.8792] as [number, number],
      seats: 1,
    };

    const result = await rideRequestService.create(payload);

    expect(apiClientMock.post).toHaveBeenCalledWith("/ride-requests", payload);
    expect(result.status).toBe("pending");
    expect(result._id).toBe("req-1");
  });

  it("gets status of a ride request by id", async () => {
    apiClientMock.get.mockResolvedValue({ data: mockPendingRequest });

    const result = await rideRequestService.getStatus("req-1");

    expect(apiClientMock.get).toHaveBeenCalledWith("/ride-requests/req-1");
    expect(result._id).toBe("req-1");
    expect(result.status).toBe("pending");
  });

  it("gets status of an accepted request with driver info", async () => {
    const acceptedRequest: RideRequest = {
      ...mockPendingRequest,
      status: "accepted",
      acceptedBy: { _id: "d-1", firstName: "Jean", lastName: "Dupont", photo: undefined, phone: "+261340000002" },
      ride: "ride-1",
    };
    apiClientMock.get.mockResolvedValue({ data: acceptedRequest });

    const result = await rideRequestService.getStatus("req-1");

    expect(result.status).toBe("accepted");
    expect(result.acceptedBy).toBeDefined();
    expect(result.ride).toBe("ride-1");
  });

  it("fetches nearby requests with lat/lng/radius params", async () => {
    apiClientMock.get.mockResolvedValue({ data: [mockPendingRequest] });

    const result = await rideRequestService.getNearby(-18.8792, 47.5361, 5);

    expect(apiClientMock.get).toHaveBeenCalledWith("/ride-requests/nearby", {
      params: { lat: -18.8792, lng: 47.5361, radius: 5 },
    });
    expect(result).toHaveLength(1);
    expect(result[0].departure).toBe("Gare routière");
  });

  it("uses default radius of 10 when not specified", async () => {
    apiClientMock.get.mockResolvedValue({ data: [] });

    await rideRequestService.getNearby(-18.8792, 47.5361);

    expect(apiClientMock.get).toHaveBeenCalledWith("/ride-requests/nearby", {
      params: { lat: -18.8792, lng: 47.5361, radius: 10 },
    });
  });

  it("driver proposes price and seats, status becomes proposed", async () => {
    const proposed: RideRequest = {
      ...mockPendingRequest,
      status: "proposed",
      proposedBy: { _id: "d-1", firstName: "Jean", lastName: "Dupont", photo: undefined, phone: "+261340000002" },
      proposedPrice: 5000,
      proposedSeats: 1,
    };
    apiClientMock.patch.mockResolvedValue({ data: proposed });

    const result = await rideRequestService.propose("req-1", 5000, 1);

    expect(apiClientMock.patch).toHaveBeenCalledWith("/ride-requests/req-1/propose", { price: 5000, seats: 1 });
    expect(result.status).toBe("proposed");
    expect(result.proposedPrice).toBe(5000);
  });

  it("passenger confirms proposal, creates ride", async () => {
    const confirmed: RideRequest = {
      ...mockPendingRequest,
      status: "accepted",
      acceptedBy: { _id: "d-1", firstName: "Jean", lastName: "Dupont", photo: undefined, phone: "+261340000002" },
      ride: "ride-1",
    };
    apiClientMock.patch.mockResolvedValue({ data: confirmed });

    const result = await rideRequestService.confirm("req-1");

    expect(apiClientMock.patch).toHaveBeenCalledWith("/ride-requests/req-1/confirm");
    expect(result.status).toBe("accepted");
    expect(result.ride).toBe("ride-1");
  });

  it("passenger rejects proposal, status resets to pending", async () => {
    const reset: RideRequest = { ...mockPendingRequest, status: "pending" };
    apiClientMock.patch.mockResolvedValue({ data: reset });

    const result = await rideRequestService.reject("req-1");

    expect(apiClientMock.patch).toHaveBeenCalledWith("/ride-requests/req-1/reject");
    expect(result.status).toBe("pending");
  });

  it("cancels a ride request and returns success message", async () => {
    apiClientMock.delete.mockResolvedValue({ data: { message: "Cancelled" } });

    const result = await rideRequestService.cancel("req-1");

    expect(apiClientMock.delete).toHaveBeenCalledWith("/ride-requests/req-1");
    expect(result.message).toBe("Cancelled");
  });

  it("returns empty array when no nearby requests found", async () => {
    apiClientMock.get.mockResolvedValue({ data: [] });

    const result = await rideRequestService.getNearby(-18.8792, 47.5361, 10);

    expect(result).toHaveLength(0);
  });
});
