import { useEffect, useCallback, useRef, useState } from 'react';
import type Peer from 'peerjs';

export interface P2PMessage {
  id: string;
  sender: string;
  content: string;
  timestamp: string;
}

export interface P2PLocationPayload {
  type: 'location';
  lat: number;
  lng: number;
  timestamp: string;
}

interface UseP2PConnectionOptions {
  peer: Peer | null;
  myPeerId: string;
  remotePeerId: string;
  onLocationUpdate?: (lat: number, lng: number) => void;
  onRideCompleted?: () => void;
}

export function useP2PConnection({
  peer,
  myPeerId,
  remotePeerId,
  onLocationUpdate,
  onRideCompleted,
}: UseP2PConnectionOptions) {
  const [messages, setMessages] = useState<P2PMessage[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const activeConnectionRef = useRef<any | null>(null);

  const appendMessage = useCallback((message: P2PMessage) => {
    setMessages((prev) => {
      if (prev.some((msg) => msg.id === message.id)) return prev;
      return [...prev, message];
    });
  }, []);

  const handleTypedPayload = useCallback((payload: any): boolean => {
    if (payload.type === 'location') {
      onLocationUpdate?.(payload.lat, payload.lng);
      return true;
    }
    if (payload.type === 'ride_completed') {
      onRideCompleted?.();
      return true;
    }
    return false;
  }, [onLocationUpdate, onRideCompleted]);

  const normalizeIncomingData = useCallback((data: unknown): P2PMessage | null => {
    let payload: any = data;
    if (typeof data === 'string') {
      try {
        payload = JSON.parse(data);
      } catch {
        payload = {
          id: `msg-${Date.now()}`,
          sender: remotePeerId || 'unknown',
          content: data,
          timestamp: new Date().toISOString(),
        };
      }
    }
    if (!payload || typeof payload !== 'object') return null;
    if (handleTypedPayload(payload)) return null;
    if (typeof payload.content !== 'string' || !payload.content.trim()) return null;
    return {
      id: typeof payload.id === 'string' && payload.id.length ? payload.id : `msg-${Date.now()}`,
      sender: typeof payload.sender === 'string' && payload.sender.length ? payload.sender : remotePeerId || 'unknown',
      content: payload.content,
      timestamp: typeof payload.timestamp === 'string' && payload.timestamp.length ? payload.timestamp : new Date().toISOString(),
    };
  }, [remotePeerId, handleTypedPayload]);

  const attachConnectionListeners = useCallback((conn: any) => {
    if (!conn) return;
    if ((conn as any).__mobileListenersAttached) return;
    (conn as any).__mobileListenersAttached = true;
    activeConnectionRef.current = conn;

    conn.on('open', () => {
      activeConnectionRef.current = conn;
      setIsConnected(true);
      setError(null);
    });

    conn.on('data', (data: unknown) => {
      const message = normalizeIncomingData(data);
      if (message) appendMessage(message);
      setError(null);
    });

    conn.on('error', (err: any) => {
      console.error('Connection error:', err);
      setError(`Connection error: ${err?.message || 'unknown'}`);
      setIsConnected(false);
      if (activeConnectionRef.current === conn) activeConnectionRef.current = null;
    });

    conn.on('close', () => {
      setIsConnected(false);
      if (activeConnectionRef.current === conn) activeConnectionRef.current = null;
    });

    if (conn.open) {
      setIsConnected(true);
      setError(null);
    }
  }, [appendMessage, normalizeIncomingData]);

  const sendMessage = useCallback((content: string) => {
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
      const conn = activeConnectionRef.current;
      if (!conn || !conn.open) {
        setError('Aucune connexion peer active. Attendez la connexion entrante.');
        return;
      }
      if (conn.peer && conn.peer !== remotePeerId) {
        setError('Connexion active liee a un autre peer.');
        return;
      }
      conn.send(message);
      appendMessage(message);
      setError(null);
    } catch (err: any) {
      console.error('Error sending message:', err);
      setError(`Failed to send message: ${err?.message || 'unknown'}`);
    }
  }, [peer, remotePeerId, myPeerId, appendMessage]);

  const sendRaw = useCallback((data: object) => {
    const conn = activeConnectionRef.current;
    if (!conn || !conn.open) return;
    conn.send(data);
  }, []);

  useEffect(() => {
    if (!peer || !myPeerId || !remotePeerId) return;
    // Reuse existing connection if one is already open (e.g. background connection from context)
    const existing = (peer as any).connections?.[remotePeerId];
    const hasOpen = Array.isArray(existing) && existing.some((c: any) => c?.open);
    if (hasOpen) return;
    const outgoing = peer.connect(remotePeerId, { reliable: true });
    attachConnectionListeners(outgoing);
    return () => {
      if (outgoing?.open) outgoing.close();
    };
  }, [peer, myPeerId, remotePeerId, attachConnectionListeners]);

  useEffect(() => {
    if (!peer || !myPeerId) return;
    const handleIncomingConnection = (conn: any) => {
      if (!remotePeerId || conn?.peer === remotePeerId) {
        activeConnectionRef.current = conn;
        attachConnectionListeners(conn);
      }
    };
    peer.on('connection', handleIncomingConnection);
    const existingByPeer = (peer as any).connections?.[remotePeerId];
    if (Array.isArray(existingByPeer) && existingByPeer.length > 0) {
      const existingOpen = existingByPeer.find((conn: any) => conn?.open) || existingByPeer[0];
      attachConnectionListeners(existingOpen);
    }
    return () => {
      if (typeof (peer as any).off === 'function') {
        (peer as any).off('connection', handleIncomingConnection);
      } else if (typeof (peer as any).removeListener === 'function') {
        (peer as any).removeListener('connection', handleIncomingConnection);
      }
    };
  }, [peer, myPeerId, remotePeerId, attachConnectionListeners]);

  return {
    messages,
    isConnected,
    error,
    sendMessage,
    sendRaw,
  };
}
