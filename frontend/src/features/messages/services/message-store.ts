import type { P2PMessage } from '../hooks/useP2PConnection';

// Module-level store: persists for the entire browser tab session regardless of component lifecycle
const store = new Map<string, P2PMessage[]>();

export const messageStore = {
  get(rideId: string): P2PMessage[] {
    return store.get(rideId) ?? [];
  },

  add(rideId: string, msg: P2PMessage): void {
    const existing = store.get(rideId) ?? [];
    if (existing.some((m) => m.id === msg.id)) return;
    store.set(rideId, [...existing, msg]);
  },

  clear(rideId: string): void {
    store.set(rideId, []);
  },
};
