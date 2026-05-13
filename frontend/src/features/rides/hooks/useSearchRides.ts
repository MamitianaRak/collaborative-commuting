import { useCallback, useState } from "react";
import { rideService } from "../services/ride.service";
import type { Ride } from "../types/ride.types";
import type { SearchParams } from "../zod-schemas/ride.schemas";

export const useSearchRides = () => {
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const searchRides = useCallback(async (params: SearchParams) => {
    setLoading(true);
    setError("");

    try {
      const data = await rideService.searchRides(params);
      setRides(data);
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : "Erreur inconnue";
      setError(`Erreur lors de la recherche. ${errorMsg}`);
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    rides,
    loading,
    error,
    searchRides,
  };
};
