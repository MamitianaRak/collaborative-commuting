import { useEffect, useCallback, useState } from 'react';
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

  // Send a message directly to a remote peer
  const sendMessage = useCallback(
    (content: string) => {
      if (!peer || !remotePeerId) {
        setError('Not connected to peer');
        return;
      }

      try {
        const conn = peer.connect(remotePeerId);

        conn.on('open', () => {
          const message: P2PMessage = {
            id: `msg-${Date.now()}`,
            sender: myPeerId,
            content,
            timestamp: new Date().toISOString(),
          };

          conn.send(message);
          setMessages((prev) => [...prev, message]);
          setError(null);
        });

        conn.on('error', (err) => {
          console.error('Connection error:', err);
          setError(`Failed to send message: ${err.message}`);
        });
      } catch (err) {
        console.error('Error sending message:', err);
        setError('Failed to send message');
      }
    },
    [peer, remotePeerId, myPeerId]
  );

  // Listen for incoming peer connections and messages
  useEffect(() => {
    if (!peer || !myPeerId) return;

    peer.on('connection', (conn) => {
      setIsConnected(true);

      conn.on('data', (data: unknown) => {
        const msg = data as P2PMessage;
        if (msg && msg.id && msg.content) {
          setMessages((prev) => [...prev, msg]);
          setError(null);
        }
      });

      conn.on('error', (err) => {
        console.error('Connection error:', err);
        setError(`Connection error: ${err.message}`);
        setIsConnected(false);
      });

      conn.on('close', () => {
        setIsConnected(false);
      });
    });
  }, [peer, myPeerId]);

  return {
    messages,
    isConnected,
    error,
    sendMessage,
  };
}
