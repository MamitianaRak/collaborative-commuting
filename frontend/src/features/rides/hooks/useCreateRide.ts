import { useCallback, useState } from "react";
import type { AxiosError } from "axios";
import { rideService } from "../services/ride.service";
import type { CreateRideFormData } from "../zod-schemas/ride.schemas";

export const useCreateRide = () => {
  const [serverError, setServerError] = useState("");

  const createRide = useCallback(async (data: CreateRideFormData) => {
    setServerError("");

    try {
      await rideService.createRide(data);
      return true;
    } catch (err) {
      const axiosError = err as AxiosError<{ message?: string }>;
      setServerError(
        axiosError.response?.data?.message || "Error creating ride",
      );
      return false;
    }
  }, []);

  const clearServerError = useCallback(() => {
    setServerError("");
  }, []);

  return {
    createRide,
    serverError,
    clearServerError,
  };
};
