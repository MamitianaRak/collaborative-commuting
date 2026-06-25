import { createContext, useContext } from 'react';
import type Peer from 'peerjs';

export interface PeerContextValue {
  peer: Peer | null;
  peerId: string;
  connected: boolean;
  error: string | null;
}

export const PeerContext = createContext<PeerContextValue | null>(null);

export function usePeerContext(): PeerContextValue {
  const ctx = useContext(PeerContext);
  if (!ctx) throw new Error('usePeerContext must be used within PeerProvider');
  return ctx;
}
