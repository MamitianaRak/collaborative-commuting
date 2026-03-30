// import { api } from '../../../shared/config/api.config';
import { Message, Conversation } from '../types/message.types';

export const messageService = {
  // TODO: Implement when backend messages module is ready
  async getConversations(): Promise<Conversation[]> {
    return [];
  },

  async getMessages(_userId: string): Promise<Message[]> {
    return [];
  },

  async sendMessage(_recipientId: string, _content: string): Promise<Message> {
    throw new Error('Not implemented - backend pending');
  },

  async markAsRead(_messageId: string): Promise<{ success: boolean }> {
    throw new Error('Not implemented - backend pending');
  },
};
