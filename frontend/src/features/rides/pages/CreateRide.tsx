import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ControlledInput, Button, Card } from "../../../shared/components";
import {
  createRideSchema,
  type CreateRideFormData,
} from "../zod-schemas/ride.schemas";
import LocationPicker from "../components/LocationPicker";
import RideMap from "../components/RideMap";
import CreateRideConfirmModal from "../components/CreateRideConfirmModal";
import { useCreateRide } from "../hooks/useCreateRide";
import { Zap, Clock } from "lucide-react";

const CreateRide = () => {
  const navigate = useNavigate();
  const [isCreating, setIsCreating] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [pendingRide, setPendingRide] = useState<CreateRideFormData | null>(
    null,
  );
  const { createRide, serverError, clearServerError } = useCreateRide();
  const {
    control,
    handleSubmit,
    register,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CreateRideFormData>({
    resolver: zodResolver(createRideSchema),
    defaultValues: {
      departure: "",
      destination: "",
      date: "",
      time: "",
      availableSeats: 1,
      price: 0,
      description: "",
      isImmediate: false,
    },
  });

  const isImmediate = watch("isImmediate") ?? false;
  const departureCoords = watch("departureCoordinates");
  const destinationCoords = watch("destinationCoordinates");
  const departureName = watch("departure");
  const destinationName = watch("destination");

  const handleImmediateToggle = (immediate: boolean) => {
    setValue("isImmediate", immediate);
    if (immediate) {
      const now = new Date();
      setValue("date", now.toISOString().split("T")[0]);
      setValue("time", now.toTimeString().slice(0, 5));
    } else {
      setValue("date", "");
      setValue("time", "");
    }
  };

  const onSubmit = (data: CreateRideFormData) => {
    clearServerError();
    setPendingRide(data);
    setIsConfirmOpen(true);
  };

  const handleConfirmPublish = async () => {
    if (!pendingRide) {
      return;
    }

    clearServerError();
    setIsCreating(true);
    const success = await createRide(pendingRide);
    if (success) {
      setIsConfirmOpen(false);
      setPendingRide(null);
      navigate("/dashboard");
    }
    setIsCreating(false);
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Proposer un trajet</h1>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Form - left side */}
        <div className="w-full lg:w-1/2">
          <div className="lg:h-[calc(100vh-200px)] lg:sticky lg:top-24">
            <Card className="h-full overflow-y-auto">
              <form
                onSubmit={handleSubmit(onSubmit)}
                data-testid="create-ride-form"
              >
                {serverError && (
                  <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4">
                    {serverError}
                  </div>
                )}

                {/* Immediate toggle */}
                <div className="flex gap-3 mb-6">
                  <button
                    type="button"
                    onClick={() => handleImmediateToggle(false)}
                    data-testid="create-ride-plan-button"
                    className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg border-2 transition-colors ${
                      !isImmediate
                        ? "border-primary-500 bg-primary-50 text-primary-700"
                        : "border-gray-200 text-gray-500 hover:border-gray-300"
                    }`}
                  >
                    <Clock size={20} />
                    <span className="font-medium">Planifier</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleImmediateToggle(true)}
                    data-testid="create-ride-now-button"
                    className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg border-2 transition-colors ${
                      isImmediate
                        ? "border-green-500 bg-green-50 text-green-700"
                        : "border-gray-200 text-gray-500 hover:border-gray-300"
                    }`}
                  >
                    <Zap size={20} />
                    <span className="font-medium">Maintenant</span>
                  </button>
                </div>

                {/* Location pickers */}
                <LocationPicker
                  label="Départ"
                  inputTestId="create-ride-departure-input"
                  suggestionsTestId="create-ride-departure-suggestions"
                  value={departureName}
                  onInputChange={(name) => {
                    setValue("departure", name, { shouldValidate: true });
                    setValue("departureCoordinates", undefined, {
                      shouldValidate: true,
                    });
                  }}
                  onLocationChange={(name, coords) => {
                    setValue("departure", name, { shouldValidate: true });
                    setValue("departureCoordinates", coords, {
                      shouldValidate: true,
                    });
                  }}
                  placeholder="Ville de départ"
                  error={
                    errors.departure?.message ||
                    errors.departureCoordinates?.message
                  }
                />

                <LocationPicker
                  label="Destination"
                  inputTestId="create-ride-destination-input"
                  suggestionsTestId="create-ride-destination-suggestions"
                  value={destinationName}
                  onInputChange={(name) => {
                    setValue("destination", name, { shouldValidate: true });
                    setValue("destinationCoordinates", undefined, {
                      shouldValidate: true,
                    });
                  }}
                  onLocationChange={(name, coords) => {
                    setValue("destination", name, { shouldValidate: true });
                    setValue("destinationCoordinates", coords, {
                      shouldValidate: true,
                    });
                  }}
                  placeholder="Ville d'arrivée"
                  error={
                    errors.destination?.message ||
                    errors.destinationCoordinates?.message
                  }
                />

                {/* Date/Time - hidden if immediate */}
                {!isImmediate && (
                  <div className="grid grid-cols-2 gap-4">
                    <ControlledInput
                      control={control}
                      name="date"
                      label="Date"
                      type="date"
                      data-testid="create-ride-date-input"
                      required
                    />
                    <ControlledInput
                      control={control}
                      name="time"
                      label="Heure"
                      type="time"
                      data-testid="create-ride-time-input"
                      required
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <ControlledInput
                    control={control}
                    name="availableSeats"
                    label="Places disponibles"
                    type="number"
                    data-testid="create-ride-seats-input"
                    min={1}
                    max={8}
                    required
                  />
                  <ControlledInput
                    control={control}
                    name="price"
                    label="Prix par personne (€)"
                    type="number"
                    data-testid="create-ride-price-input"
                    min={0}
                    placeholder="15"
                    required
                  />
                </div>

                <div className="mb-4">
                  <label
                    htmlFor="description"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Description
                  </label>
                  <textarea
                    id="description"
                    data-testid="create-ride-description-input"
                    rows={3}
                    className={`w-full border rounded-lg px-3 py-2 resize-none ${
                      errors.description ? "border-red-500" : "border-gray-300"
                    } focus:ring-2 focus:ring-primary-500 focus:border-transparent`}
                    placeholder="Point de rendez-vous, informations utiles..."
                    {...register("description")}
                  />
                  {errors.description && (
                    <p className="text-red-500 text-sm mt-1">
                      {errors.description.message}
                    </p>
                  )}
                </div>

                <div className="flex gap-4">
                  <Button
                    type="submit"
                    variant="primary"
                    data-testid="create-ride-submit-button"
                    className="flex-1"
                    disabled={isSubmitting || isCreating}
                  >
                    {isSubmitting || isCreating
                      ? "Préparation..."
                      : isImmediate
                        ? "Vérifier et partir"
                        : "Vérifier et publier"}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    data-testid="create-ride-cancel-button"
                    onClick={() => navigate(-1)}
                  >
                    Annuler
                  </Button>
                </div>
              </form>
            </Card>
          </div>
        </div>

        {/* Map - right side (desktop) / top (mobile) */}
        <div className="w-full lg:w-1/2 order-first lg:order-last">
          <div className="h-[300px] lg:h-[calc(100vh-200px)] lg:sticky lg:top-24">
            <RideMap
              departureCoords={departureCoords}
              destinationCoords={destinationCoords}
              departureName={departureName}
              destinationName={destinationName}
            />
          </div>
        </div>
      </div>

      <CreateRideConfirmModal
        isOpen={isConfirmOpen}
        data={pendingRide}
        isSubmitting={isCreating}
        onCancel={() => {
          if (isCreating) {
            return;
          }
          setIsConfirmOpen(false);
        }}
        onConfirm={handleConfirmPublish}
      />
    </div>
  );
};

export default CreateRide;
