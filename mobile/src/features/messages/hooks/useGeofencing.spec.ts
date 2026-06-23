import { describe, it, expect } from 'vitest';
import { haversineDistance, checkGeofence } from './useGeofencing';

describe('haversineDistance', () => {
  it('returns 0 for identical coordinates', () => {
    expect(haversineDistance(47.5361, -18.8792, 47.5361, -18.8792)).toBe(0);
  });

  it('returns distance in meters between two points', () => {
    // ~200m apart
    const dist = haversineDistance(47.5361, -18.8792, 47.5379, -18.8792);
    expect(dist).toBeGreaterThan(150);
    expect(dist).toBeLessThan(250);
  });
});

describe('checkGeofence', () => {
  it('returns hasArrived=true when within radius', () => {
    const result = checkGeofence(
      { lat: 47.5361, lng: -18.8792 },
      { lat: 47.5362, lng: -18.8792 },
      200,
    );
    expect(result.hasArrived).toBe(true);
  });

  it('returns hasArrived=false when outside radius', () => {
    const result = checkGeofence(
      { lat: 47.5361, lng: -18.8792 },
      { lat: 47.6000, lng: -18.8792 },
      200,
    );
    expect(result.hasArrived).toBe(false);
  });

  it('returns hasArrived=false when destination is null', () => {
    const result = checkGeofence({ lat: 47.5361, lng: -18.8792 }, null, 200);
    expect(result.hasArrived).toBe(false);
  });
});
