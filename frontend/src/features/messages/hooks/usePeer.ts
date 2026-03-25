import { useEffect, useRef, useState } from 'react';
import Peer from 'peerjs';

interface UsePeerOptions {
  userId: string;
  peerId?: string;
}

export function usePeer({ userId, peerId }: UsePeerOptions) {
  const peerRef = useRef<Peer | null>(null);
  const [peer, setPeer] = useState<Peer | null>(null);
  const [peerId_generated, setPeerId_generated] = useState<string>('');
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Initialize Peer connection with public PeerJS server
    const newPeer = new Peer(peerId || `user-${userId}-${Date.now()}`, {
      host: '0.peerjs.com',
      secure: true,
      port: 443,
      path: '/',
    });

    newPeer.on('open', (id) => {
      console.log('Peer connected with ID:', id);
      setPeerId_generated(id);
      setPeer(newPeer);
      setConnected(true);
      setError(null);
    });

    newPeer.on('error', (err) => {
      console.error('Peer connection error:', err);
      setError(`Peer connection error: ${err.type}`);
      setConnected(false);
    });

    newPeer.on('disconnected', () => {
      console.warn('Peer disconnected from server');
      setConnected(false);
    });

    peerRef.current = newPeer;

    return () => {
      if (peerRef.current) {
        peerRef.current.destroy();
      }
    };
  }, [userId, peerId]);

  return {
    peer,
    peerId: peerId_generated,
    connected,
    error,
  };
}
