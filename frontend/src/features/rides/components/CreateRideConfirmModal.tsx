import { useEffect } from "react";
import { Button } from "../../../shared/components";
import type { CreateRideFormData } from "../zod-schemas/ride.schemas";
import CreateRideSummary from "./CreateRideSummary";

interface CreateRideConfirmModalProps {
  isOpen: boolean;
  data: CreateRideFormData | null;
  isSubmitting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

const CreateRideConfirmModal = ({
  isOpen,
  data,
  isSubmitting,
  onCancel,
  onConfirm,
}: CreateRideConfirmModalProps) => {
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSubmitting) {
        onCancel();
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, isSubmitting, onCancel]);

  if (!isOpen || !data) {
    return null;
  }

  return (
    <div
      data-testid="create-ride-confirm-modal"
      className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-ride-confirm-title"
      onClick={() => {
        if (!isSubmitting) {
          onCancel();
        }
      }}
    >
      <div
        className="w-full max-w-xl rounded-2xl bg-white shadow-xl"
        onClick={(event) => {
          event.stopPropagation();
        }}
      >
        <div className="border-b border-gray-100 px-5 py-4">
          <h2
            id="create-ride-confirm-title"
            className="text-lg font-semibold text-gray-900"
          >
            Confirmer la publication du trajet
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            Vérifiez une dernière fois les informations avant de publier.
          </p>
        </div>

        <div className="px-5 py-4">
          <CreateRideSummary
            departure={data.departure}
            destination={data.destination}
            date={data.date}
            time={data.time}
            price={data.price}
            availableSeats={data.availableSeats}
            isImmediate={Boolean(data.isImmediate)}
            className="mb-0"
          />
        </div>

        <div className="flex justify-end gap-3 border-t border-gray-100 px-5 py-4">
          <Button
            type="button"
            variant="secondary"
            data-testid="create-ride-confirm-cancel-button"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            Retour
          </Button>
          <Button
            type="button"
            variant="primary"
            data-testid="create-ride-confirm-submit-button"
            onClick={onConfirm}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Publication..." : "Confirmer et publier"}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default CreateRideConfirmModal;
