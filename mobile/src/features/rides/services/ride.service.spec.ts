import { beforeEach, describe, expect, it, vi } from "vitest";

const { apiClientMock, axiosPostMock } = vi.hoisted(() => ({
  apiClientMock: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  },
  axiosPostMock: vi.fn(),
}));

vi.mock("axios", () => ({
  default: {
    create: vi.fn(() => apiClientMock),
    post: axiosPostMock,
  },
  create: vi.fn(() => apiClientMock),
  post: axiosPostMock,
}));

vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: vi.fn(),
    setItem: vi.fn(),
    multiRemove: vi.fn(),
  },
}));

vi.mock("../../../shared/config/api.config", () => ({
  API_CONFIG: {
    BASE_URL: "http://localhost:5000/api",
    TIMEOUT: 10000,
  },
}));

import { rideService } from "./ride.service";
import type { Ride } from "../types/ride.types";

describe("rideService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("searches rides with query params", async () => {
    const mockedRides: Ride[] = [
      {
        _id: "ride_1",
        departure: "Paris",
        destination: "Lyon",
        date: "2026-04-30",
        time: "08:00",
        availableSeats: 2,
        price: 20000,
        status: "active",
      },
    ];

    // Backend returns a paginated response: { data: Ride[], meta: {...} }
    apiClientMock.get.mockResolvedValue({ data: { data: mockedRides } });

    const params = {
      departure: "Paris",
      destination: "Lyon",
      date: "2026-04-30",
    };

    const result = await rideService.searchRides(params);

    expect(apiClientMock.get).toHaveBeenCalledWith("/rides/search", { params });
    expect(result).toEqual(mockedRides);
  });

  it("creates a ride", async () => {
    const payload = {
      departure: "Paris",
      destination: "Marseille",
      date: "2026-05-01",
      time: "07:30",
      availableSeats: 3,
      price: 30000,
    };

    const createdRide: Ride = {
      _id: "ride_2",
      ...payload,
      status: "active",
    };

    apiClientMock.post.mockResolvedValue({ data: createdRide });

    const result = await rideService.createRide(payload);

    expect(apiClientMock.post).toHaveBeenCalledWith("/rides", payload);
    expect(result).toEqual(createdRide);
  });

  it("books a ride with seats", async () => {
    apiClientMock.post.mockResolvedValue({ data: {} });

    await rideService.bookRide("ride_3", 2);

    expect(apiClientMock.post).toHaveBeenCalledWith("/rides/ride_3/book", {
      seats: 2,
    });
  });
});
