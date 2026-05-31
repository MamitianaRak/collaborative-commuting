import apiClient from '../../../shared/config/api.config';
import type { PaymentStatus } from '../types/ride.types';

export const paymentService = {
  createCheckoutSession: async (bookingId: string): Promise<{ url: string; sessionId: string }> => {
    const response = await apiClient.post('/payments/checkout-session', { bookingId });
    return response.data;
  },

  createPaymentIntent: async (bookingId: string): Promise<{ clientSecret: string; amount: number }> => {
    const response = await apiClient.post('/payments/payment-intent', { bookingId });
    return response.data;
  },

  getPaymentStatus: async (bookingId: string): Promise<{ paymentStatus: PaymentStatus; status: string; stripeSessionId: string | null }> => {
    const response = await apiClient.get(`/payments/status/${bookingId}`);
    return response.data;
  },
};
