import { beforeEach, describe, expect, it, vi } from "vitest";

const apiClientMock = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  interceptors: {
    request: { use: vi.fn() },
    response: { use: vi.fn() },
  },
}));

vi.mock("../../../shared/config/api.config", () => ({
  default: apiClientMock,
}));

import { paymentService } from "./payment.service";

describe("paymentService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("createCheckoutSession", () => {
    it("calls POST /payments/checkout-session and returns url and sessionId", async () => {
      const mockResponse = {
        data: {
          url: "https://checkout.stripe.com/pay/cs_test_123",
          sessionId: "cs_test_123",
        },
      };

      apiClientMock.post.mockResolvedValue(mockResponse);

      const result = await paymentService.createCheckoutSession("booking-1");

      expect(apiClientMock.post).toHaveBeenCalledWith(
        "/payments/checkout-session",
        { bookingId: "booking-1" },
      );
      expect(result.url).toBe("https://checkout.stripe.com/pay/cs_test_123");
      expect(result.sessionId).toBe("cs_test_123");
    });

    it("propagates API errors", async () => {
      const error = new Error("Network error");
      apiClientMock.post.mockRejectedValue(error);

      await expect(
        paymentService.createCheckoutSession("booking-1"),
      ).rejects.toThrow("Network error");
    });
  });

  describe("createPaymentIntent", () => {
    it("calls POST /payments/payment-intent and returns clientSecret and amount", async () => {
      const mockResponse = {
        data: {
          clientSecret: "pi_test_123_secret",
          amount: 50,
        },
      };

      apiClientMock.post.mockResolvedValue(mockResponse);

      const result = await paymentService.createPaymentIntent("booking-1");

      expect(apiClientMock.post).toHaveBeenCalledWith(
        "/payments/payment-intent",
        { bookingId: "booking-1" },
      );
      expect(result.clientSecret).toBe("pi_test_123_secret");
      expect(result.amount).toBe(50);
    });

    it("propagates API errors", async () => {
      const error = new Error("Payment intent creation failed");
      apiClientMock.post.mockRejectedValue(error);

      await expect(
        paymentService.createPaymentIntent("booking-1"),
      ).rejects.toThrow("Payment intent creation failed");
    });
  });

  describe("getPaymentStatus", () => {
    it("calls GET /payments/status/:bookingId and returns payment status", async () => {
      const mockResponse = {
        data: {
          paymentStatus: "paid",
          status: "confirmed",
          stripeSessionId: "pi_test_123",
        },
      };

      apiClientMock.get.mockResolvedValue(mockResponse);

      const result = await paymentService.getPaymentStatus("booking-1");

      expect(apiClientMock.get).toHaveBeenCalledWith(
        "/payments/status/booking-1",
      );
      expect(result.paymentStatus).toBe("paid");
      expect(result.status).toBe("confirmed");
    });

    it("propagates API errors", async () => {
      const error = new Error("Not found");
      apiClientMock.get.mockRejectedValue(error);

      await expect(
        paymentService.getPaymentStatus("booking-1"),
      ).rejects.toThrow("Not found");
    });
  });
});
