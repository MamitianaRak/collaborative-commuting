// import { api } from '../../../shared/config/api.config';
import { Message, Conversation } from '../types/message.types';

export const messageService = {
  // Get all conversations for current user
  // Note: P2P chat is handled via PeerJS. This endpoint will fetch persistent conversation history from backend.
  async getConversations(): Promise<Conversation[]> {
    try {
      // TODO: Implement backend endpoint /messages/conversations
      // const response = await api.get('/messages/conversations');
      // return response.data;
      return [];
    } catch (error) {
      console.error('Failed to fetch conversations:', error);
      throw error;
    }
  },

  // Get messages for a specific conversation from history
  // Note: Real-time messages use PeerJS P2P. This fetches stored message history.
  async getMessages(_userId: string): Promise<Message[]> {
    try {
      // TODO: Implement backend endpoint /messages/conversation/:userId
      // const response = await api.get(`/messages/conversation/${_userId}`);
      // return response.data;
      return [];
    } catch (error) {
      console.error('Failed to fetch messages:', error);
      throw error;
    }
  },

  // Send a message and store in database
  // Note: P2P transmission via PeerJS happens separately.
  async sendMessage(_recipientId: string, _content: string): Promise<Message> {
    try {
      // TODO: Implement backend endpoint POST /messages
      // const response = await api.post('/messages', { recipientId: _recipientId, content: _content });
      // return response.data;
      throw new Error('Not implemented - backend pending');
    } catch (error) {
      console.error('Failed to send message:', error);
      throw error;
    }
  },

  // Mark message as read in database
  async markAsRead(_messageId: string): Promise<{ success: boolean }> {
    try {
      // TODO: Implement backend endpoint PUT /messages/:messageId/read
      // const response = await api.put(`/messages/${_messageId}/read`);
      // return response.data;
      throw new Error('Not implemented - backend pending');
    } catch (error) {
      console.error('Failed to mark message as read:', error);
      throw error;
    }
  },
};
