export interface Message {
  _id: string;
  sender: {
    _id: string;
    name: string;
    avatar?: string;
  };
  recipient: {
    _id: string;
    name: string;
    avatar?: string;
  };
  content: string;
  read: boolean;
  createdAt: string;
  rideId?: string;
}

export interface Conversation {
  _id: string;
  participantId: string;
  participantName: string;
  participantAvatar?: string;
  lastMessage?: Message;
  unreadCount: number;
  updatedAt: string;
}

export interface P2PMessage {
  id: string;
  sender: string;
  content: string;
  timestamp: string;
}
