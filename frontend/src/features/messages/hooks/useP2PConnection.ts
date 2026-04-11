/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useCallback, useRef, useState } from 'react';
import type Peer from 'peerjs';

export interface P2PMessage {
  id: string;
  sender: string;
  content: string;
  timestamp: string;
}

interface UseP2PConnectionOptions {
  peer: Peer | null;
  myPeerId: string;
  remotePeerId: string;
}

export function useP2PConnection({
  peer,
  myPeerId,
  remotePeerId,
}: UseP2PConnectionOptions) {
  const [messages, setMessages] = useState<P2PMessage[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const activeConnectionRef = useRef<any | null>(null);

  const appendMessage = useCallback((message: P2PMessage) => {
    setMessages((prev) => {
      if (prev.some((msg) => msg.id === message.id)) {
        return prev;
      }
      return [...prev, message];
    });
  }, []);

  const attachConnectionListeners = useCallback((conn: any) => {
    if (!conn) {
      return;
    }

    if ((conn as any).__webListenersAttached) {
      return;
    }

    (conn as any).__webListenersAttached = true;
    activeConnectionRef.current = conn;

    conn.on('open', () => {
      activeConnectionRef.current = conn;
      setIsConnected(true);
      setError(null);
    });

    conn.on('data', (data: unknown) => {
      const msg = data as P2PMessage;
      if (!msg || typeof msg.content !== 'string' || !msg.content.trim()) {
        return;
      }

      appendMessage({
        id: msg.id || `msg-${Date.now()}`,
        sender: msg.sender || remotePeerId || 'unknown',
        content: msg.content,
        timestamp: msg.timestamp || new Date().toISOString(),
      });
      setError(null);
    });

    conn.on('error', (err: any) => {
      console.error('Connection error:', err);
      setError(`Connection error: ${err?.message || 'unknown'}`);
      setIsConnected(false);
      if (activeConnectionRef.current === conn) {
        activeConnectionRef.current = null;
      }
    });

    conn.on('close', () => {
      setIsConnected(false);
      if (activeConnectionRef.current === conn) {
        activeConnectionRef.current = null;
      }
    });

    if (conn.open) {
      setIsConnected(true);
      setError(null);
    }
  }, [appendMessage, remotePeerId]);

  const sendMessage = useCallback(
    (content: string) => {
      if (!peer || !remotePeerId) {
        setError('Not connected to peer');
        return;
      }

      try {
        const message: P2PMessage = {
          id: `msg-${Date.now()}`,
          sender: myPeerId,
          content,
          timestamp: new Date().toISOString(),
        };

        let conn = activeConnectionRef.current;
        if (!conn || (conn.peer && conn.peer !== remotePeerId)) {
          conn = peer.connect(remotePeerId);
          attachConnectionListeners(conn);
        }

        if (!conn.open) {
          setError('Connexion en cours, reessayez dans un instant');
          return;
        }

        conn.send(message);
        appendMessage(message);
        setError(null);
      } catch (err: any) {
        console.error('Error sending message:', err);
        setError(`Failed to send message: ${err?.message || 'unknown'}`);
      }
    },
    [peer, remotePeerId, myPeerId, appendMessage, attachConnectionListeners]
  );

  useEffect(() => {
    if (!peer || !myPeerId) return;

    const onIncomingConnection = (conn: any) => {
      if (remotePeerId && conn?.peer && conn.peer !== remotePeerId) {
        return;
      }
      attachConnectionListeners(conn);
    };

    peer.on('connection', onIncomingConnection);

    const existingByPeer = (peer as any).connections?.[remotePeerId];
    if (Array.isArray(existingByPeer) && existingByPeer.length > 0) {
      const existingOpen = existingByPeer.find((conn: any) => conn?.open) || existingByPeer[0];
      attachConnectionListeners(existingOpen);
    }

    return () => {
      if (typeof (peer as any).off === 'function') {
        (peer as any).off('connection', onIncomingConnection);
      } else if (typeof (peer as any).removeListener === 'function') {
        (peer as any).removeListener('connection', onIncomingConnection);
      }
    };
  }, [peer, myPeerId, remotePeerId, attachConnectionListeners]);

  return {
    messages,
    isConnected,
    error,
    sendMessage,
  };
}
