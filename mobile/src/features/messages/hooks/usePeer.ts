import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import type Peer from 'peerjs';
import {
  RTCPeerConnection,
  RTCSessionDescription,
  RTCIceCandidate,
  registerGlobals,
} from 'react-native-webrtc';
import { API_CONFIG } from '../../../shared/config/api.config';
import { peerService } from '../services/message.service';

const RECOVERABLE_ERRORS = ['network', 'server-error', 'socket-error', 'socket-closed', 'unavailable-id'];
const MAX_RETRIES = 5;

// Generated client-side rather than left blank: our PeerServer doesn't expose
// the `/:key/id` generation endpoint PeerJS would otherwise call, which made
// `new Peer()` (no id) fail with a "server-error" 404.
const generateRandomPeerId = () =>
  `peer-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

const setupWebRTCGlobals = () => {
  if (Platform.OS === 'web') return;

  const globalAny = globalThis as any;
  if (!globalAny.RTCPeerConnection) globalAny.RTCPeerConnection = RTCPeerConnection as any;
  if (!globalAny.RTCSessionDescription) globalAny.RTCSessionDescription = RTCSessionDescription as any;
  if (!globalAny.RTCIceCandidate) globalAny.RTCIceCandidate = RTCIceCandidate as any;
  if (!globalAny.window) globalAny.window = globalAny;
  if (!globalAny.self) globalAny.self = globalAny;
};

interface UsePeerOptions {
  userId: string;
  username: string;
  isDriver: boolean;
  peerId?: string;
}

export function usePeer({ userId, username, isDriver, peerId }: UsePeerOptions) {
  const peerRef = useRef<Peer | null>(null);
  const [peer, setPeer] = useState<Peer | null>(null);
  const [generatedPeerId, setGeneratedPeerId] = useState<string>('');
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const retryCountRef = useRef(0);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let isCancelled = false;

    const scheduleRetry = () => {
      if (isCancelled || retryCountRef.current >= MAX_RETRIES) return;
      retryCountRef.current += 1;
      const delay = Math.min(1000 * Math.pow(2, retryCountRef.current - 1), 10000);
      retryTimerRef.current = setTimeout(() => {
        if (!isCancelled) setRetryKey((k) => k + 1);
      }, delay);
    };

    const initPeer = async () => {
      try {
        setupWebRTCGlobals();
        if (Platform.OS !== 'web') registerGlobals();

        /* eslint-disable @typescript-eslint/no-require-imports */
        const peerModule = require('peerjs');
        const PeerConstructor = peerModule.default ?? peerModule;
        if (isCancelled) return;

        // Random id per connection (not tied to userId): other clients always
        // resolve our *current* peerId via the backend (GET /peer/user/:userId),
        // so a stable id would only risk colliding with a stale session the
        // PeerServer hasn't expired yet.
        const newPeer = new PeerConstructor(peerId || generateRandomPeerId(), {
          host: API_CONFIG.PEER_HOST,
          secure: false,
          port: Number(API_CONFIG.PEER_PORT || 5000),
          path: '/peer',
          debug: 2,
        });

        newPeer.on('open', (id: string) => {
          setGeneratedPeerId(id);
          setPeer(newPeer);
          setConnected(true);
          setError(null);
          retryCountRef.current = 0;
          peerService.registerPeer(id, userId, username, isDriver);
        });

        newPeer.on('disconnected', () => {
          setConnected(false);
          if (!isCancelled && !newPeer.destroyed) {
            newPeer.reconnect();
          }
        });

        newPeer.on('error', (err: any) => {
          const errType: string = err?.type || '';
          setError(`Peer error: ${errType || err?.message || 'unknown'}`);
          setConnected(false);
          if (RECOVERABLE_ERRORS.includes(errType)) {
            scheduleRetry();
          }
        });

        peerRef.current = newPeer;
      } catch (err: any) {
        setError(`Failed to initialize peer: ${err?.message || 'unknown error'}`);
        setConnected(false);
        scheduleRetry();
      }
    };

    initPeer();

    return () => {
      isCancelled = true;
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
      if (peerRef.current) {
        const id = peerRef.current.id;
        peerRef.current.destroy();
        peerRef.current = null;
        if (id) peerService.disconnectPeer(id);
      }
    };
  }, [peerId, userId, username, isDriver, retryKey]);

  return {
    peer,
    peerId: generatedPeerId,
    connected,
    error,
  };
}
