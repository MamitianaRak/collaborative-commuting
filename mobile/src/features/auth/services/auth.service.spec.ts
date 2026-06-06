import { beforeEach, describe, expect, it, vi } from "vitest";

const { apiClientMock, axiosPostMock, asyncStorageMock } = vi.hoisted(() => ({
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
  asyncStorageMock: {
    getItem: vi.fn(),
    setItem: vi.fn(),
    multiRemove: vi.fn(),
  },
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
  default: asyncStorageMock,
}));

vi.mock("../../../shared/config/api.config", () => ({
  API_CONFIG: {
    BASE_URL: "http://localhost:5000/api",
    TIMEOUT: 10000,
  },
}));

import { authService } from "./auth.service";

describe("authService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("logs in and stores auth data", async () => {
    const payload = { email: "test@mail.com", password: "Password123!" };
    const responseData = {
      token: "token_1",
      refreshToken: "refresh_1",
      user: {
        _id: "u1",
        firstName: "Test",
        lastName: "User",
        email: "test@mail.com",
      },
    };

    apiClientMock.post.mockResolvedValue({ data: responseData });

    const result = await authService.login(payload);

    expect(apiClientMock.post).toHaveBeenCalledWith("/auth/login", payload);
    expect(asyncStorageMock.setItem).toHaveBeenCalledWith(
      "@auth_token",
      "token_1"
    );
    expect(asyncStorageMock.setItem).toHaveBeenCalledWith(
      "@auth_refresh_token",
      "refresh_1"
    );
    expect(asyncStorageMock.setItem).toHaveBeenCalledWith(
      "@auth_user",
      JSON.stringify(responseData.user)
    );
    expect(result).toEqual(responseData);
  });

  it("returns parsed stored user", async () => {
    asyncStorageMock.getItem.mockResolvedValue(
      JSON.stringify({ _id: "u2", firstName: "Jane", lastName: "Doe" })
    );

    const result = await authService.getStoredUser();

    expect(asyncStorageMock.getItem).toHaveBeenCalledWith("@auth_user");
    expect(result).toEqual({ _id: "u2", firstName: "Jane", lastName: "Doe" });
  });

  it("clears auth data on logout even if api fails", async () => {
    apiClientMock.post.mockRejectedValue(new Error("expired token"));

    await authService.logout();

    expect(apiClientMock.post).toHaveBeenCalledWith("/auth/logout");
    expect(asyncStorageMock.multiRemove).toHaveBeenCalledWith([
      "@auth_token",
      "@auth_refresh_token",
      "@auth_user",
    ]);
  });

  it("verifies email with valid token", async () => {
    const mockResponse = { message: "Email verified successfully" };
    apiClientMock.get.mockResolvedValue({ data: mockResponse });

    const result = await authService.verifyEmail("valid_token_123");

    expect(apiClientMock.get).toHaveBeenCalledWith(
      "/auth/verify-email?token=valid_token_123"
    );
    expect(result).toEqual(mockResponse);
  });

  it("handles invalid verification token", async () => {
    const error = new Error("Invalid or expired verification token");
    apiClientMock.get.mockRejectedValue(error);

    await expect(authService.verifyEmail("invalid_token")).rejects.toThrow(
      "Invalid or expired verification token"
    );
    expect(apiClientMock.get).toHaveBeenCalledWith(
      "/auth/verify-email?token=invalid_token"
    );
  });

  it("handles expired verification token", async () => {
    const error = new Error("Invalid or expired verification token");
    apiClientMock.get.mockRejectedValue(error);

    await expect(authService.verifyEmail("expired_token_xyz")).rejects.toThrow(
      "Invalid or expired verification token"
    );
  });

  it("handles network error during email verification", async () => {
    const error = new Error("Network error");
    apiClientMock.get.mockRejectedValue(error);

    await expect(authService.verifyEmail("token")).rejects.toThrow(
      "Network error"
    );
  });

  it("returns correct message format for verified email", async () => {
    const mockResponse = {
      message: "Email verified successfully",
    };
    apiClientMock.get.mockResolvedValue({ data: mockResponse });

    const result = await authService.verifyEmail("valid_token");

    expect(result).toHaveProperty("message");
    expect(typeof result.message).toBe("string");
  });
});
