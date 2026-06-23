import { useEffect } from 'react';
import * as Location from 'expo-location';

export type LocationMessage = {
  type: 'location';
  lat: number;
  lng: number;
  timestamp: string;
};

export function sendLocationUpdate(
  conn: { open: boolean; send: (data: any) => void } | null,
  lat: number,
  lng: number,
): void {
  if (!conn || !conn.open) return;
  const msg: LocationMessage = {
    type: 'location',
    lat,
    lng,
    timestamp: new Date().toISOString(),
  };
  conn.send(msg);
}

interface UseRideTrackingOptions {
  sendRaw: (data: object) => void;
  enabled: boolean;
  onPositionUpdate?: (lat: number, lng: number) => void;
}

export function useRideTracking({ sendRaw, enabled, onPositionUpdate }: UseRideTrackingOptions) {
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let watcher: Location.LocationSubscription | null = null;

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted' || cancelled) return;
      watcher = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.Balanced, timeInterval: 5000, distanceInterval: 10 },
        (location) => {
          const { latitude, longitude } = location.coords;
          sendRaw({ type: 'location', lat: latitude, lng: longitude, timestamp: new Date().toISOString() });
          onPositionUpdate?.(latitude, longitude);
        },
      );
    })();

    return () => {
      cancelled = true;
      watcher?.remove();
    };
  }, [enabled, sendRaw]);
}
