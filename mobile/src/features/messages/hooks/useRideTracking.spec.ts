import { describe, it, expect, vi } from 'vitest';

vi.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: vi.fn().mockResolvedValue({ status: 'granted' }),
  watchPositionAsync: vi.fn().mockResolvedValue({ remove: vi.fn() }),
  Accuracy: { Balanced: 3 },
}));

import { sendLocationUpdate } from './useRideTracking';

describe('sendLocationUpdate', () => {
  it('sends a typed location message via the connection', () => {
    const mockConn = { open: true, send: vi.fn() };
    sendLocationUpdate(mockConn as any, 47.5361, -18.8792);
    expect(mockConn.send).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'location', lat: 47.5361, lng: -18.8792 }),
    );
  });

  it('does nothing when connection is not open', () => {
    const mockConn = { open: false, send: vi.fn() };
    sendLocationUpdate(mockConn as any, 47.5361, -18.8792);
    expect(mockConn.send).not.toHaveBeenCalled();
  });

  it('does nothing when connection is null', () => {
    expect(() => sendLocationUpdate(null, 47.5361, -18.8792)).not.toThrow();
  });
});
