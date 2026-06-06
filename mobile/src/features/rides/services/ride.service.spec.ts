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
import type { Ride, UserRidesResponse, UserBookingsResponse } from "../types/ride.types";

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

  it("loads user rides as driver and passenger", async () => {
    const mockedResponse: UserRidesResponse = {
      ridesAsDriver: [
        {
          _id: "ride_10",
          departure: "Nantes",
          destination: "Rennes",
          date: "2026-06-01",
          time: "09:00",
          availableSeats: 2,
          price: 15000,
          status: "active",
        },
      ],
      ridesAsPassenger: [
        {
          _id: "ride_11",
          departure: "Bordeaux",
          destination: "Toulouse",
          date: "2026-06-02",
          time: "14:00",
          availableSeats: 1,
          price: 18000,
          status: "active",
        },
      ],
    };

    apiClientMock.get.mockResolvedValue({ data: mockedResponse });

    const result = await rideService.getUserRides("user_1");

    expect(apiClientMock.get).toHaveBeenCalledWith("/users/user_1/rides");
    expect(result).toEqual(mockedResponse);
  });

  it("loads user bookings as passenger and as driver", async () => {
    const mockedResponse: UserBookingsResponse = {
      asPassenger: [
        {
          _id: "booking_1",
          ride: {
            _id: "ride_1",
            departure: "Paris",
            destination: "Lyon",
            date: "2026-06-01",
            time: "09:00",
            price: 20,
            driver: {
              _id: "driver_1",
              firstName: "Alice",
              lastName: "Martin",
              rating: 4.8,
              ratingCount: 12,
            },
          },
          seats: 2,
          status: "confirmed",
        },
      ],
      asDriver: [],
    };

    apiClientMock.get.mockResolvedValue({ data: mockedResponse });

    const result = await rideService.getUserBookings("user_1");

    expect(apiClientMock.get).toHaveBeenCalledWith("/users/user_1/bookings");
    expect(result).toEqual(mockedResponse);
    expect(result.asPassenger).toHaveLength(1);
    expect(result.asPassenger[0].ride.departure).toBe("Paris");
    expect(result.asPassenger[0].seats).toBe(2);
  });

  it("returns empty bookings arrays when user has no bookings", async () => {
    const mockedResponse: UserBookingsResponse = { asPassenger: [], asDriver: [] };

    apiClientMock.get.mockResolvedValue({ data: mockedResponse });

    const result = await rideService.getUserBookings("user_2");

    expect(apiClientMock.get).toHaveBeenCalledWith("/users/user_2/bookings");
    expect(result.asPassenger).toHaveLength(0);
    expect(result.asDriver).toHaveLength(0);
  });

  it("returns list of passengers for a ride", async () => {
    const mockPassengers = [
      { _id: "p1", firstName: "Alice", lastName: "Martin" },
      { _id: "p2", firstName: "Bob", lastName: "Dupont" },
    ];
    apiClientMock.get.mockResolvedValue({ data: mockPassengers });

    const result = await rideService.getPassengers("ride-1");

    expect(apiClientMock.get).toHaveBeenCalledWith("/rides/ride-1/passengers");
    expect(result).toHaveLength(2);
    expect(result[0].firstName).toBe("Alice");
  });

  it("propagates error when fetching passengers fails", async () => {
    apiClientMock.get.mockRejectedValue(new Error("Forbidden"));

    await expect(rideService.getPassengers("ride-1")).rejects.toThrow("Forbidden");
  });
});
