import api from '../../../shared/config/api.config';
import { Message, Conversation } from '../types/message.types';
import type { PopulatedBooking, UserBookingsResponse } from '../../rides/types/ride.types';

export interface ChatAccessResponse {
  allowed: boolean;
  partnerId: string;
  partnerName: string;
}

export interface PeerByUserIdResponse {
  data: {
    peerId: string;
  };
}

export const messageService = {
  // Get confirmed bookings for current user (as passenger AND as driver)
  async getMyBookings(userId: string): Promise<PopulatedBooking[]> {
    try {
      const response = await api.get<UserBookingsResponse>(`/users/${userId}/bookings`);
      const asPassenger = response.data.asPassenger ?? [];
      const asDriver: PopulatedBooking[] = (response.data.asDriver ?? []).map((b) => ({
        _id: b._id,
        ride: {
          _id: b.ride._id,
          departure: b.ride.departure,
          destination: b.ride.destination,
          date: b.ride.date,
          time: '',
          price: b.ride.price,
          driver: b.user,
        },
        seats: b.seats,
        status: b.status,
        createdAt: b.createdAt,
      }));
      return [...asPassenger, ...asDriver];
    } catch (error) {
      console.error('Failed to fetch bookings:', error);
      return [];
    }
  },

  // Check chat access for a ride and get partner info
  async getChatAccess(rideId: string): Promise<ChatAccessResponse> {
    const response = await api.get<ChatAccessResponse>(`/rides/${rideId}/chat-access`);
    return response.data;
  },

  async registerPeer(peerId: string, userId: string, username: string): Promise<void> {
    try {
      await api.post('/peer/register', { peerId, userId, username });
    } catch (error) {
      console.error('Failed to register peer:', error);
    }
  },

  async disconnectPeer(peerId: string): Promise<void> {
    try {
      await api.delete(`/peer/disconnect/${peerId}`);
    } catch (error) {
      console.error('Failed to disconnect peer:', error);
    }
  },

  // Get PeerJS peer ID for a user
  async getPeerByUserId(userId: string): Promise<string> {
    const response = await api.get<PeerByUserIdResponse>(`/peer/user/${userId}`);
    return response.data.data.peerId;
  },
  // Get all conversations for current user
  // Note: P2P chat is handled via PeerJS. This endpoint will fetch persistent conversation history from backend.
  async getConversations(): Promise<Conversation[]> {
    try {
      const response = await api.get('/messages/conversations');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch conversations:', error);
      return [];
    }
  },

  // Get messages for a specific conversation from history
  // Note: Real-time messages use PeerJS P2P. This fetches stored message history.
  async getMessages(_userId: string): Promise<Message[]> {
    try {
      const response = await api.get(`/messages/conversation/${_userId}`);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch messages:', error);
      return [];
    }
  },

  // Send a message and store in database
  // Note: P2P transmission via PeerJS happens separately.
  async sendMessage(_recipientId: string, _content: string): Promise<Message> {
    try {
      const response = await api.post('/messages', { receiverId: _recipientId, content: _content });
      return response.data;
    } catch (error) {
      console.error('Failed to send message:', error);
      throw error;
    }
  },

  // Mark message as read in database
  async markAsRead(_messageId: string): Promise<{ success: boolean }> {
    try {
      const response = await api.put(`/messages/${_messageId}/read`);
      return response.data;
    } catch (error) {
      console.error('Failed to mark message as read:', error);
      throw error;
    }
  },
};
