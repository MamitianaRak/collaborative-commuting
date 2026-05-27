import api from "../../../shared/config/api.config";
import type { PaymentStatus } from "../types/ride.types";

export const paymentService = {
  createCheckoutSession: async (bookingId: string): Promise<{ url: string; sessionId: string }> => {
    const response = await api.post("/payments/checkout-session", { bookingId });
    return response.data;
  },

  getPaymentStatus: async (bookingId: string): Promise<{ paymentStatus: PaymentStatus; status: string; stripeSessionId: string | null }> => {
    const response = await api.get(`/payments/status/${bookingId}`);
    return response.data;
  },
};
