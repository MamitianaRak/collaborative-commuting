import { createContext, useContext, type ReactNode } from 'react';
import type Peer from 'peerjs';
import { usePeer } from '../hooks';
import { useAuth } from '../../auth';

interface PeerContextValue {
  peer: Peer | null;
  peerId: string;
  connected: boolean;
  error: string | null;
}

const PeerContext = createContext<PeerContextValue | null>(null);

export function usePeerContext(): PeerContextValue {
  const ctx = useContext(PeerContext);
  if (!ctx) throw new Error('usePeerContext must be used within PeerProvider');
  return ctx;
}

function PeerInitializer({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?._id || '';
  const username = user ? `${user.firstName} ${user.lastName}`.trim() : userId;

  const value = usePeer({ userId, username });

  return <PeerContext.Provider value={value}>{children}</PeerContext.Provider>;
}

export function PeerProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();

  if (!user) {
    return (
      <PeerContext.Provider value={{ peer: null, peerId: '', connected: false, error: null }}>
        {children}
      </PeerContext.Provider>
    );
  }

  return <PeerInitializer>{children}</PeerInitializer>;
}
