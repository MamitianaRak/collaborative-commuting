import { beforeEach, describe, expect, it, vi } from "vitest";

const apiMock = vi.hoisted(() => ({
  get: vi.fn(),
  put: vi.fn(),
  post: vi.fn(),
  interceptors: {
    request: { use: vi.fn() },
    response: { use: vi.fn() },
  },
}));

vi.mock("../../../shared/config/api.config", () => ({
  default: apiMock,
}));

import { userService } from "./user.service";
import type { UserBookingsResponse } from "../../rides/types/ride.types";

describe("userService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getUserBookings", () => {
    it("returns asPassenger and asDriver from the API", async () => {
      const mockResponse: UserBookingsResponse = {
        asPassenger: [
          {
            _id: "booking1",
            ride: {
              _id: "ride1",
              departure: "Paris",
              destination: "Lyon",
              date: "2026-06-01",
              time: "09:00",
              price: 20,
              driver: {
                _id: "driver1",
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

      apiMock.get.mockResolvedValue({ data: mockResponse });

      const result = await userService.getUserBookings("user1");

      expect(apiMock.get).toHaveBeenCalledWith("/users/user1/bookings");
      expect(result.asPassenger).toHaveLength(1);
      expect(result.asPassenger[0].ride.departure).toBe("Paris");
      expect(result.asPassenger[0].seats).toBe(2);
      expect(result.asPassenger[0].status).toBe("confirmed");
      expect(result.asDriver).toHaveLength(0);
    });

    it("returns empty arrays when user has no bookings", async () => {
      apiMock.get.mockResolvedValue({ data: { asPassenger: [], asDriver: [] } });

      const result = await userService.getUserBookings("user2");

      expect(apiMock.get).toHaveBeenCalledWith("/users/user2/bookings");
      expect(result.asPassenger).toHaveLength(0);
      expect(result.asDriver).toHaveLength(0);
    });

    it("returns asDriver bookings when user is a driver", async () => {
      const mockResponse: UserBookingsResponse = {
        asPassenger: [],
        asDriver: [
          {
            _id: "booking2",
            ride: {
              _id: "ride2",
              departure: "Nantes",
              destination: "Rennes",
              date: "2026-07-01",
              price: 15,
            },
            user: {
              _id: "passenger1",
              firstName: "Bob",
              lastName: "Dupont",
              rating: 4.2,
              ratingCount: 6,
            },
            seats: 1,
            status: "confirmed",
          },
        ],
      };

      apiMock.get.mockResolvedValue({ data: mockResponse });

      const result = await userService.getUserBookings("driver1");

      expect(result.asDriver).toHaveLength(1);
      expect(result.asDriver[0].user.firstName).toBe("Bob");
      expect(result.asDriver[0].ride.departure).toBe("Nantes");
    });

    it("propagates API errors", async () => {
      apiMock.get.mockRejectedValue(new Error("Network error"));

      await expect(userService.getUserBookings("user1")).rejects.toThrow(
        "Network error",
      );
    });
  });
});
