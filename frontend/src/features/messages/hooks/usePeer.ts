import { useEffect, useRef, useState } from "react";
import Peer from "peerjs";
import { messageService } from "../services/message.service";

const RECOVERABLE_ERRORS = ['network', 'server-error', 'socket-error', 'socket-closed', 'unavailable-id'];
const MAX_RETRIES = 5;

// Generated client-side rather than left blank: our PeerServer doesn't expose
// the `/:key/id` generation endpoint PeerJS would otherwise call, which made
// `new Peer()` (no id) fail with a "server-error" 404.
const generateRandomPeerId = () =>
  `peer-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

interface UsePeerOptions {
  userId: string;
  username?: string;
  peerId?: string;
}

export function usePeer({ userId, username, peerId }: UsePeerOptions) {
  const peerRef = useRef<Peer | null>(null);
  const [peer, setPeer] = useState<Peer | null>(null);
  const [peerId_generated, setPeerId_generated] = useState<string>("");
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const retryCountRef = useRef(0);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const peerHost = import.meta.env.VITE_PEER_HOST || window.location.hostname;
    const peerPort = Number(import.meta.env.VITE_PEER_PORT || 5000);
    const peerPath = import.meta.env.VITE_PEER_PATH || "/peer";
    const peerSecure =
      import.meta.env.VITE_PEER_SECURE === "true" ||
      window.location.protocol === "https:";

    let isCancelled = false;
    let registeredId: string | null = null;

    const scheduleRetry = () => {
      if (isCancelled || retryCountRef.current >= MAX_RETRIES) return;
      retryCountRef.current += 1;
      const delay = Math.min(1000 * Math.pow(2, retryCountRef.current - 1), 10000);
      retryTimerRef.current = setTimeout(() => {
        if (!isCancelled) setRetryKey((k) => k + 1);
      }, delay);
    };

    // Random id per connection (not tied to userId): other clients always
    // resolve our *current* peerId via the backend (GET /peer/user/:userId),
    // so a stable id would only risk colliding with a stale session the
    // PeerServer hasn't expired yet.
    const newPeer = new Peer(peerId || generateRandomPeerId(), {
      host: peerHost,
      secure: peerSecure,
      port: peerPort,
      path: peerPath,
    });

    newPeer.on("open", (id) => {
      registeredId = id;
      setPeerId_generated(id);
      setPeer(newPeer);
      setConnected(true);
      setError(null);
      retryCountRef.current = 0;
      messageService.registerPeer(id, userId, username || userId);
    });

    newPeer.on("disconnected", () => {
      setConnected(false);
      if (!isCancelled && !newPeer.destroyed) {
        newPeer.reconnect();
      }
    });

    newPeer.on("error", (err) => {
      const errType: string = err.type || '';
      setError(`Peer error: ${errType}`);
      setConnected(false);
      if (RECOVERABLE_ERRORS.includes(errType)) {
        scheduleRetry();
      }
    });

    const handleBeforeUnload = () => {
      if (registeredId) messageService.disconnectPeer(registeredId);
    };
    window.addEventListener("beforeunload", handleBeforeUnload);

    peerRef.current = newPeer;

    return () => {
      isCancelled = true;
      window.removeEventListener("beforeunload", handleBeforeUnload);
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
      if (peerRef.current) {
        const id = peerRef.current.id;
        peerRef.current.destroy();
        peerRef.current = null;
        if (id) messageService.disconnectPeer(id);
      }
    };
  }, [userId, peerId, username, retryKey]);

  return {
    peer,
    peerId: peerId_generated,
    connected,
    error,
  };
}
