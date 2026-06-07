import { beforeEach, describe, expect, it, vi } from "vitest";

const apiClientMock = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  interceptors: {
    request: { use: vi.fn() },
    response: { use: vi.fn() },
  },
}));

vi.mock("../../../shared/config/api.config", () => ({
  default: apiClientMock,
}));

import { userService } from "./user.service";

describe("userService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("updateProfile", () => {
    it("calls PUT /users/:id and returns updated profile", async () => {
      const mockProfile = {
        _id: "user-1",
        firstName: "Alice",
        lastName: "Martin",
        email: "alice@test.com",
        isDriver: false,
        rating: 4.5,
        ratingCount: 10,
      };
      apiClientMock.put.mockResolvedValue({ data: mockProfile });

      const result = await userService.updateProfile("user-1", {
        firstName: "Alice",
        lastName: "Martin",
      });

      expect(apiClientMock.put).toHaveBeenCalledWith("/users/user-1", {
        firstName: "Alice",
        lastName: "Martin",
      });
      expect(result.firstName).toBe("Alice");
    });

    it("propagates API errors", async () => {
      apiClientMock.put.mockRejectedValue(new Error("Network error"));

      await expect(
        userService.updateProfile("user-1", { firstName: "Alice" })
      ).rejects.toThrow("Network error");
    });
  });

  describe("uploadPhoto", () => {
    it("calls POST /users/:id/photo with FormData", async () => {
      const mockProfile = {
        _id: "user-1",
        firstName: "Alice",
        lastName: "Martin",
        email: "alice@test.com",
        photo: "https://res.cloudinary.com/test/photo.jpg",
        isDriver: false,
        rating: 4.5,
        ratingCount: 10,
      };
      apiClientMock.post.mockResolvedValue({ data: mockProfile });

      const result = await userService.uploadPhoto(
        "user-1",
        "file:///tmp/photo.jpg",
        "image/jpeg"
      );

      expect(apiClientMock.post).toHaveBeenCalledWith(
        "/users/user-1/photo",
        expect.anything(),
        expect.objectContaining({
          headers: { "Content-Type": "multipart/form-data" },
        })
      );
      expect(result.photo).toBe("https://res.cloudinary.com/test/photo.jpg");
    });

    it("propagates API errors", async () => {
      apiClientMock.post.mockRejectedValue(new Error("Upload failed"));

      await expect(
        userService.uploadPhoto("user-1", "file:///tmp/photo.jpg", "image/jpeg")
      ).rejects.toThrow("Upload failed");
    });
  });
});
