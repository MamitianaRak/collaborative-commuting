import { type ReactNode } from 'react';
import { usePeer } from '../hooks';
import { useAuth } from '../../auth';
import { PeerContext } from './usePeerContext';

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
