import { beforeEach, describe, expect, it, vi } from "vitest";

const apiClientMock = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  delete: vi.fn(),
  interceptors: {
    request: { use: vi.fn() },
    response: { use: vi.fn() },
  },
}));

vi.mock("../../../shared/config/api.config", () => ({
  default: apiClientMock,
}));

import { reportService } from "./report.service";

describe("reportService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("reportUser", () => {
    it("calls POST /users/:id/report with reason", async () => {
      apiClientMock.post.mockResolvedValue({ data: undefined });

      await reportService.reportUser("user-1", { reason: "no_show" });

      expect(apiClientMock.post).toHaveBeenCalledWith("/users/user-1/report", {
        reason: "no_show",
      });
    });

    it("calls POST with reason and description", async () => {
      apiClientMock.post.mockResolvedValue({ data: undefined });

      await reportService.reportUser("user-1", {
        reason: "fraud",
        description: "Test description",
      });

      expect(apiClientMock.post).toHaveBeenCalledWith("/users/user-1/report", {
        reason: "fraud",
        description: "Test description",
      });
    });

    it("propagates API errors", async () => {
      apiClientMock.post.mockRejectedValue(new Error("Network error"));

      await expect(
        reportService.reportUser("user-1", { reason: "other" })
      ).rejects.toThrow("Network error");
    });
  });

  describe("blockUser", () => {
    it("calls POST /users/:id/block", async () => {
      apiClientMock.post.mockResolvedValue({ data: undefined });

      await reportService.blockUser("user-1");

      expect(apiClientMock.post).toHaveBeenCalledWith("/users/user-1/block");
    });

    it("propagates API errors", async () => {
      apiClientMock.post.mockRejectedValue(new Error("Network error"));

      await expect(reportService.blockUser("user-1")).rejects.toThrow(
        "Network error"
      );
    });
  });

  describe("unblockUser", () => {
    it("calls DELETE /users/:id/block", async () => {
      apiClientMock.delete.mockResolvedValue({ data: undefined });

      await reportService.unblockUser("user-1");

      expect(apiClientMock.delete).toHaveBeenCalledWith("/users/user-1/block");
    });

    it("propagates API errors", async () => {
      apiClientMock.delete.mockRejectedValue(new Error("Network error"));

      await expect(reportService.unblockUser("user-1")).rejects.toThrow(
        "Network error"
      );
    });
  });

  describe("getBlockedUsers", () => {
    it("calls GET /users/blocked and returns list", async () => {
      const mockUsers = [
        { _id: "u1", firstName: "John", lastName: "Doe", email: "john@test.com" },
      ];
      apiClientMock.get.mockResolvedValue({ data: mockUsers });

      const result = await reportService.getBlockedUsers();

      expect(apiClientMock.get).toHaveBeenCalledWith("/users/blocked");
      expect(result).toEqual(mockUsers);
    });

    it("propagates API errors", async () => {
      apiClientMock.get.mockRejectedValue(new Error("Network error"));

      await expect(reportService.getBlockedUsers()).rejects.toThrow(
        "Network error"
      );
    });
  });
});
