import { useCallback, useEffect, useState } from "react";
import { rideService } from "../services/ride.service";
import type { Ride } from "../types/ride.types";

interface UseRideDetailsResult {
  ride: Ride | null;
  loading: boolean;
  error: string;
  bookRide: (seats: number) => Promise<boolean>;
}

export const useRideDetails = (rideId?: string): UseRideDetailsResult => {
  const [ride, setRide] = useState<Ride | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchRide = useCallback(async () => {
    if (!rideId) {
      setError("Trajet introuvable");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const data = await rideService.getRideById(rideId);
      setRide(data);
    } catch {
      setError("Erreur lors du chargement du trajet");
    } finally {
      setLoading(false);
    }
  }, [rideId]);

  useEffect(() => {
    void fetchRide();
  }, [fetchRide]);

  const bookRide = useCallback(
    async (seats: number): Promise<boolean> => {
      if (!rideId) {
        setError("Trajet introuvable");
        return false;
      }

      try {
        await rideService.bookRide(rideId, seats);
        await fetchRide();
        return true;
      } catch {
        return false;
      }
    },
    [fetchRide, rideId],
  );

  return {
    ride,
    loading,
    error,
    bookRide,
  };
};
