import api from '../../../shared/config/api.config';
import axios from 'axios';
import { Message, Conversation } from '../types/message.types';

export const peerService = {
  async registerPeer(peerId: string, userId: string, username: string, isDriver: boolean) {
    try {
      await api.post('/peer/register', { peerId, userId, username, isDriver });
    } catch {
      // silent — peer registration is best-effort
    }
  },

  async getPeerByUserId(userId: string): Promise<string | null> {
    try {
      const response = await api.get(`/peer/user/${userId}`);
      return response.data?.data?.peerId ?? null;
    } catch {
      return null;
    }
  },

  async disconnectPeer(peerId: string) {
    try {
      await api.delete(`/peer/disconnect/${peerId}`);
    } catch {
      // silent
    }
  },
};

const getUserName = (user: any): string => {
  if (!user) return 'User';
  if (user.name) return user.name;
  const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ').trim();
  return fullName || user.email || 'User';
};

const mapMessage = (message: any): Message => ({
  _id: String(message._id),
  sender: {
    _id: String(message.sender?._id || message.sender || ''),
    name: getUserName(message.sender),
    avatar: message.sender?.photo,
  },
  recipient: {
    _id: String(message.receiver?._id || message.recipient?._id || message.receiver || ''),
    name: getUserName(message.receiver || message.recipient),
    avatar: (message.receiver || message.recipient)?.photo,
  },
  content: String(message.content || ''),
  read: Boolean(message.isRead ?? message.read),
  createdAt: String(message.createdAt || new Date().toISOString()),
  rideId: message.ride ? String(message.ride) : undefined,
});

export const messageService = {
  async getConversations(): Promise<Conversation[]> {
    try {
      const response = await api.get('/messages/conversations');
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        return [];
      }
      console.error('Failed to fetch conversations:', error);
      return [];
    }
  },

  async getMessages(_userId: string): Promise<Message[]> {
    try {
      const response = await api.get(`/messages/conversation/${_userId}`);
      if (!Array.isArray(response.data)) {
        return [];
      }
      return response.data.map(mapMessage);
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        return [];
      }
      console.error('Failed to fetch messages:', error);
      return [];
    }
  },

  async sendMessage(_recipientId: string, _content: string): Promise<Message> {
    try {
      const response = await api.post('/messages', { receiverId: _recipientId, content: _content });
      return mapMessage(response.data);
    } catch (error) {
      console.error('Failed to send message:', error);
      throw error;
    }
  },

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
