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

const setupWebRTCGlobals = () => {
  if (Platform.OS === 'web') {
    return;
  }

  const globalAny = globalThis as any;

  if (!globalAny.RTCPeerConnection) {
    globalAny.RTCPeerConnection = RTCPeerConnection as any;
  }
  if (!globalAny.RTCSessionDescription) {
    globalAny.RTCSessionDescription = RTCSessionDescription as any;
  }
  if (!globalAny.RTCIceCandidate) {
    globalAny.RTCIceCandidate = RTCIceCandidate as any;
  }
  if (!globalAny.window) {
    globalAny.window = globalAny;
  }
  if (!globalAny.self) {
    globalAny.self = globalAny;
  }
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

  useEffect(() => {
    let isCancelled = false;

    const initPeer = async () => {
      try {
        setupWebRTCGlobals();

        if (Platform.OS !== 'web') {
          registerGlobals();
        }
        /* eslint-disable @typescript-eslint/no-require-imports */

        const peerModule = require('peerjs');
        const PeerConstructor = peerModule.default ?? peerModule;
        if (isCancelled) {
          return;
        }

        const peerHost = API_CONFIG.PEER_HOST;
        const peerPort = Number(API_CONFIG.PEER_PORT || 5000);
        const peerPath = '/peer';
        const peerSecure = false;

        const newPeer = new PeerConstructor(peerId || `user-${userId}-${Date.now()}`, {
          host: peerHost,
          secure: peerSecure,
          port: peerPort,
          path: peerPath,
          debug: 2,
        });

        newPeer.on('open', (id: string) => {
          setGeneratedPeerId(id);
          setPeer(newPeer);
          setConnected(true);
          setError(null);
          peerService.registerPeer(id, userId, username, isDriver);
        });

        newPeer.on('error', (err: any) => {
          console.error('Peer connection error:', err);
          setError(`Peer connection error: ${err?.type || err?.message || 'unknown'}`);
          setConnected(false);
        });

        newPeer.on('disconnected', () => {
          setConnected(false);
        });

        peerRef.current = newPeer;
      } catch (err: any) {
        console.error('Failed to initialize peer:', err);
        setError(`Failed to initialize peer: ${err?.message || 'unknown error'}`);
        setConnected(false);
      }
    };

    initPeer();

    return () => {
      isCancelled = true;
      if (peerRef.current) {
        const id = peerRef.current.id;
        peerRef.current.destroy();
        if (id) peerService.disconnectPeer(id);
      }
    };
  }, [peerId, userId, username, isDriver]);

  return {
    peer,
    peerId: generatedPeerId,
    connected,
    error,
  };
}
