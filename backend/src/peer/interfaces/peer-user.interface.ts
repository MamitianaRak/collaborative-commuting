export interface PeerUser {
  peerId: string;
  userId: string;
  username: string;
  isDriver: boolean;
  connectedAt: Date;
  lastReconnectedAt?: Date;
  reconnectionCount?: number;
}

export interface PeerReconnectionEvent {
  userId: string;
  oldPeerId?: string;
  newPeerId: string;
  timestamp: Date;
}
