import React, { createContext, useContext } from 'react';
import { useAuth } from '../../auth/context/AuthContext';
import { usePeer } from '../hooks/usePeer';

type MessagesPeerContextValue = ReturnType<typeof usePeer>;

const MessagesPeerContext = createContext<MessagesPeerContextValue | null>(null);

export const MessagesPeerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const userId = user?._id || 'anonymous';
  const username = user ? `${user.firstName} ${user.lastName}`.trim() || user.email : 'Utilisateur';
  const isDriver = user?.isDriver ?? false;
  const peerState = usePeer({ userId, username, isDriver });

  return <MessagesPeerContext.Provider value={peerState}>{children}</MessagesPeerContext.Provider>;
};

export const useMessagesPeer = (): MessagesPeerContextValue => {
  const context = useContext(MessagesPeerContext);
  if (!context) {
    throw new Error('useMessagesPeer must be used within MessagesPeerProvider');
  }
  return context;
};
