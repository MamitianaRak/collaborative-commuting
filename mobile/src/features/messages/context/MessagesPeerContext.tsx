import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useAuth } from '../../auth/context/AuthContext';
import { usePeer } from '../hooks/usePeer';
import { useRideTracking } from '../hooks/useRideTracking';
import { checkGeofence } from '../hooks/useGeofencing';
import { rideService } from '../../rides/services/ride.service';
import { peerService } from '../services/message.service';
import type { P2PMessage } from '../hooks/useP2PConnection';

// ─── Types ────────────────────────────────────────────────────────────────────

interface RideInfo {
  rideId: string;
  bookingId: string;
  passengerId: string;
  passengerPeerId: string | null;
  departureCoords: { lat: number; lng: number } | null;
  destinationCoords: { lat: number; lng: number } | null;
  status: 'confirmed' | 'in_progress' | 'completed';
}

type PeerState = ReturnType<typeof usePeer>;

interface MessagesPeerContextValue extends PeerState {
  getMessages: (remotePeerId: string) => P2PMessage[];
  addMessage: (remotePeerId: string, msg: P2PMessage) => void;
  clearConversation: (remotePeerId: string) => void;
  driverPositions: Record<string, { lat: number; lng: number }>;
  arrivalRideId: string | null;
  completedRideIds: string[];
  confirmArrival: (rideId: string) => Promise<void>;
  dismissArrival: () => void;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────


// ─── Context ──────────────────────────────────────────────────────────────────

const MessagesPeerContext = createContext<MessagesPeerContextValue | null>(null);

export const MessagesPeerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const userId = user?._id || 'anonymous';
  const username = user ? `${user.firstName} ${user.lastName}`.trim() || user.email : 'Utilisateur';
  const isDriver = user?.isDriver ?? false;
  const peerState = usePeer({ userId, username, isDriver });

  // ── Message store ────────────────────────────────────────────────────────────

  const messagesMapRef = useRef<Record<string, P2PMessage[]>>({});
  const [, forceUpdate] = useState(0);

  const getMessages = useCallback((remotePeerId: string) =>
    messagesMapRef.current[remotePeerId] ?? [], []);

  const addMessage = useCallback((remotePeerId: string, msg: P2PMessage) => {
    const existing = messagesMapRef.current[remotePeerId] ?? [];
    if (existing.some((m) => m.id === msg.id)) return;
    messagesMapRef.current = {
      ...messagesMapRef.current,
      [remotePeerId]: [...existing, msg],
    };
    forceUpdate((n) => n + 1);
  }, []);

  const clearConversation = useCallback((remotePeerId: string) => {
    messagesMapRef.current = { ...messagesMapRef.current, [remotePeerId]: [] };
    forceUpdate((n) => n + 1);
  }, []);

  // ── Active ride management (driver) ─────────────────────────────────────────

  const [rides, setRides] = useState<RideInfo[]>([]);
  const ridesRef = useRef<RideInfo[]>([]);
  ridesRef.current = rides;

  const connectionRefs = useRef<Record<string, any>>({});
  const arrivedRef = useRef<Set<string>>(new Set());

  const [driverPositions, setDriverPositions] = useState<Record<string, { lat: number; lng: number }>>({});
  const [arrivalRideId, setArrivalRideId] = useState<string | null>(null);
  const [completedRideIds, setCompletedRideIds] = useState<string[]>([]);

  // Load immediate confirmed rides for the driver
  useEffect(() => {
    if (!isDriver || !userId || userId === 'anonymous') return;

    async function loadImmediateRides() {
      try {
        const data = await rideService.getUserBookings(userId);
        const immediate = (data.asDriver ?? []).filter(
          (b: any) => b.status === 'confirmed'
        );

        const rideInfos: RideInfo[] = await Promise.all(
          immediate.map(async (booking: any) => {
            let departureCoords = null;
            let destinationCoords = null;
            try {
              const ride = await rideService.getRideById(booking.ride._id);
              if (ride.departureLocation?.coordinates) {
                const [lng, lat] = ride.departureLocation.coordinates;
                departureCoords = { lat, lng };
              }
              if (ride.destinationLocation?.coordinates) {
                const [lng, lat] = ride.destinationLocation.coordinates;
                destinationCoords = { lat, lng };
              }
            } catch { /* coordinates unavailable */ }

            const passengerId = booking.user?._id ?? null;
            let passengerPeerId: string | null = null;
            if (passengerId) {
              try { passengerPeerId = await peerService.getPeerByUserId(passengerId); } catch { /* peer offline */ }
            }

            return {
              rideId: booking.ride._id,
              bookingId: booking._id,
              passengerId: passengerId ?? '',
              passengerPeerId,
              departureCoords,
              destinationCoords,
              status: 'confirmed' as const,
            };
          })
        );

        setRides(rideInfos);
      } catch (err) {
        console.error('Failed to load immediate rides:', err);
      }
    }

    loadImmediateRides();
  }, [isDriver, userId]);

  // Connect to a passenger peer and store in connectionRefs
  const connectToPassenger = useCallback((peer: any, passengerPeerId: string) => {
    if (connectionRefs.current[passengerPeerId]) return;
    const conn = peer.connect(passengerPeerId, { reliable: true });
    connectionRefs.current[passengerPeerId] = conn;
    conn.on('close', () => { delete connectionRefs.current[passengerPeerId]; });
    conn.on('error', () => { delete connectionRefs.current[passengerPeerId]; });
  }, []);

  // Establish background P2P connections — retries every 30s for offline/dropped passengers
  useEffect(() => {
    const peer = peerState.peer;
    if (!peer || !isDriver) return;

    const attempt = async () => {
      // Resolve missing peer IDs (passenger came online after initial load)
      const updated: RideInfo[] = await Promise.all(
        ridesRef.current.map(async (ride) => {
          if (ride.passengerPeerId) return ride;
          try {
            const peerId = await peerService.getPeerByUserId(ride.passengerId);
            return peerId ? { ...ride, passengerPeerId: peerId } : ride;
          } catch {
            return ride;
          }
        })
      );

      const hasNew = updated.some(
        (r, i) => r.passengerPeerId !== ridesRef.current[i]?.passengerPeerId
      );
      if (hasNew) setRides(updated);

      // Connect to any peer that has an ID but no active connection
      updated.forEach((ride) => {
        if (ride.passengerPeerId) connectToPassenger(peer, ride.passengerPeerId);
      });
    };

    attempt();
    const interval = setInterval(attempt, 30_000);
    return () => clearInterval(interval);
  }, [peerState.peer, isDriver, connectToPassenger]);

  const [myPosition, setMyPosition] = useState<{ lat: number; lng: number } | null>(null);

  // Broadcast raw data to all connected passengers
  const broadcastRaw = useCallback((data: object) => {
    Object.values(connectionRefs.current).forEach((conn) => {
      if (conn?.open) conn.send(data);
    });
  }, []);

  // GPS tracking — runs whenever there are immediate rides, independent of chat
  useRideTracking({
    sendRaw: broadcastRaw,
    enabled: isDriver && rides.length > 0,
    onPositionUpdate: (lat, lng) => setMyPosition({ lat, lng }),
  });

  // Geofencing — departure + destination (uses ref to avoid stale closure loop)
  useEffect(() => {
    if (!myPosition || !isDriver) return;

    ridesRef.current.forEach((ride) => {
      // Departure: driver near pickup → ride starts
      if (
        ride.status === 'confirmed' &&
        ride.departureCoords &&
        !arrivedRef.current.has(`dep-${ride.rideId}`)
      ) {
        const { hasArrived } = checkGeofence(myPosition, ride.departureCoords, 200);
        if (hasArrived) {
          arrivedRef.current.add(`dep-${ride.rideId}`);
          setRides((prev) =>
            prev.map((r) => r.rideId === ride.rideId ? { ...r, status: 'in_progress' } : r)
          );
          const conn = ride.passengerPeerId ? connectionRefs.current[ride.passengerPeerId] : null;
          if (conn?.open) conn.send({ type: 'ride_started' });
        }
      }

      // Destination: driver near drop-off → show arrival modal
      if (
        ride.status === 'in_progress' &&
        ride.destinationCoords &&
        !arrivedRef.current.has(`arr-${ride.rideId}`)
      ) {
        const { hasArrived } = checkGeofence(myPosition, ride.destinationCoords, 200);
        if (hasArrived) {
          arrivedRef.current.add(`arr-${ride.rideId}`);
          setArrivalRideId(ride.rideId);
        }
      }
    });
  }, [myPosition, isDriver]);

  const confirmArrival = useCallback(async (rideId: string) => {
    await rideService.completeRide(rideId);
    const ride = ridesRef.current.find((r) => r.rideId === rideId);
    if (ride?.passengerPeerId) {
      const conn = connectionRefs.current[ride.passengerPeerId];
      if (conn?.open) conn.send({ type: 'ride_completed' });
      clearConversation(ride.passengerPeerId);
    }
    setRides((prev) => prev.map((r) => r.rideId === rideId ? { ...r, status: 'completed' } : r));
    setCompletedRideIds((prev) => [...prev, rideId]);
    setArrivalRideId(null);
  }, [clearConversation]);

  const dismissArrival = useCallback(() => setArrivalRideId(null), []);

  // ── Global incoming listener ─────────────────────────────────────────────────

  useEffect(() => {
    const peer = peerState.peer;
    if (!peer) return;

    const handleConnection = (conn: any) => {
      conn.on('data', (data: any) => {
        if (!data) return;
        const senderPeerId: string = conn.peer;

        // Driver location update → store for passenger's map
        if (data.type === 'location' && typeof data.lat === 'number') {
          setDriverPositions((prev) => ({ ...prev, [senderPeerId]: { lat: data.lat, lng: data.lng } }));
          return;
        }

        // ride_completed → mark for passenger side
        if (data.type === 'ride_completed') {
          setCompletedRideIds((prev) =>
            prev.includes(senderPeerId) ? prev : [...prev, senderPeerId]
          );
          return;
        }

        // Skip other system messages
        if (data.type) return;

        // Regular chat message
        if (typeof data.content !== 'string' || !data.content.trim()) return;
        addMessage(senderPeerId, {
          id: data.id || `msg-${senderPeerId}-${Date.now()}`,
          sender: senderPeerId,
          content: data.content,
          timestamp: data.timestamp || new Date().toISOString(),
        });
      });
    };

    peer.on('connection', handleConnection);
    return () => {
      if (typeof (peer as any).off === 'function') {
        (peer as any).off('connection', handleConnection);
      } else if (typeof (peer as any).removeListener === 'function') {
        (peer as any).removeListener('connection', handleConnection);
      }
    };
  }, [peerState.peer, addMessage]);

  return (
    <MessagesPeerContext.Provider value={{
      ...peerState,
      getMessages,
      addMessage,
      clearConversation,
      driverPositions,
      arrivalRideId,
      completedRideIds,
      confirmArrival,
      dismissArrival,
    }}>
      {children}
    </MessagesPeerContext.Provider>
  );
};

export const useMessagesPeer = (): MessagesPeerContextValue => {
  const context = useContext(MessagesPeerContext);
  if (!context) throw new Error('useMessagesPeer must be used within MessagesPeerProvider');
  return context;
};
