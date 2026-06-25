/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useCallback, useRef, useState } from 'react';
import type Peer from 'peerjs';

export interface P2PMessage {
  id: string;
  sender: string;
  content: string;
  timestamp: string;
}

interface LocationPayload {
  type: 'location';
  lat: number;
  lng: number;
}

interface RideCompletedPayload {
  type: 'ride_completed';
}

type TypedPayload = LocationPayload | RideCompletedPayload;

interface UseP2PConnectionOptions {
  peer: Peer | null;
  myPeerId: string;
  remotePeerId: string;
  onLocationUpdate?: (lat: number, lng: number) => void;
  onRideCompleted?: () => void;
  onMessage?: (msg: P2PMessage) => void;
}

export function useP2PConnection({
  peer,
  myPeerId,
  remotePeerId,
  onLocationUpdate,
  onRideCompleted,
  onMessage,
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
      const payload = data as (P2PMessage & Partial<TypedPayload>);
      if (!payload) return;

      // Handle typed system messages first
      if (payload.type === 'location') {
        const loc = payload as unknown as LocationPayload;
        if (typeof loc.lat === 'number' && typeof loc.lng === 'number') {
          onLocationUpdate?.(loc.lat, loc.lng);
        }
        return;
      }

      if (payload.type === 'ride_completed') {
        onRideCompleted?.();
        return;
      }

      // Regular chat message
      const msg = payload as P2PMessage;
      if (typeof msg.content !== 'string' || !msg.content.trim()) {
        return;
      }

      const normalized: P2PMessage = {
        id: msg.id || `msg-${Date.now()}`,
        sender: msg.sender || remotePeerId || 'unknown',
        content: msg.content,
        timestamp: msg.timestamp || new Date().toISOString(),
      };
      appendMessage(normalized);
      onMessage?.(normalized);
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
  }, [appendMessage, remotePeerId, onLocationUpdate, onRideCompleted, onMessage]);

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
      // Accept connection from the active peer (or any peer when no specific peer is set)
      if (remotePeerId && conn?.peer && conn.peer !== remotePeerId) return;
      // Let attachConnectionListeners set activeConnectionRef and isConnected
      attachConnectionListeners(conn);
    };

    peer.on('connection', onIncomingConnection);

    // Reuse existing open connection if available
    const existingByPeer = (peer as any).connections?.[remotePeerId];
    if (Array.isArray(existingByPeer) && existingByPeer.length > 0) {
      const existingOpen = existingByPeer.find((c: any) => c?.open) ?? existingByPeer[0];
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

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  return {
    messages,
    isConnected,
    error,
    sendMessage,
    clearMessages,
  };
}
