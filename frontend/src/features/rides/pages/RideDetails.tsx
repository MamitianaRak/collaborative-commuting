import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Card, Button, Loading } from "../../../shared/components";
import RideMap from "../components/RideMap";
import { useRideDetails } from "../hooks/useRideDetails";
import { useAuth } from "../../auth/context/AuthContext";
import { reportService } from "../../users/services/report.service";
import { rideService } from "../services/ride.service";
// TODO: import ReportModal from "../../users/components/ReportModal";

type Passenger = { _id: string; firstName: string; lastName: string; photo?: string; paymentStatus?: 'unpaid' | 'paid' | 'failed' };

const RideDetails = () => {
  const { id } = useParams<{ id: string }>();
  const { ride, loading, error, bookRide } = useRideDetails(id);
  const { user } = useAuth();
  const [bookingSeats, setBookingSeats] = useState(1);
  const [passengers, setPassengers] = useState<Passenger[]>([]);
  const [blockedPassengers, setBlockedPassengers] = useState<Set<string>>(new Set());
  const [isBlocking, setIsBlocking] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  // TODO: const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  const isDriver = Boolean(
    user && ride?.driver?._id && user._id === ride.driver._id,
  );

  useEffect(() => {
    if (!id) return;
    rideService.getPassengers(id).then(setPassengers).catch(() => {});
  }, [id]);

  const handleBlockPassenger = async (passengerId: string) => {
    try {
      await reportService.blockUser(passengerId);
      setBlockedPassengers((prev) => new Set(prev).add(passengerId));
    } catch {
      alert("Erreur lors du blocage");
    }
  };

  const handleBlock = async () => {
    if (!ride?.driver?._id) return;
    setIsBlocking(true);
    try {
      await reportService.blockUser(ride.driver._id);
      setIsBlocked(true);
    } catch {
      alert("Erreur lors du blocage");
    } finally {
      setIsBlocking(false);
    }
  };

  const handleBooking = async () => {
    if (!canBook) {
      alert("Ce trajet n'est plus réservable.");
      return;
    }

    const success = await bookRide(bookingSeats);
    if (success) {
      alert("Réservation effectuée avec succès !");
    } else {
      alert("Erreur lors de la réservation");
    }
  };

  if (loading) return <Loading fullScreen />;
  if (error)
    return (
      <div className="container mx-auto px-4 py-8 text-red-600">{error}</div>
    );
  if (!ride)
    return <div className="container mx-auto px-4 py-8">Trajet non trouvé</div>;

  const departureCoords =
    ride.departureLocation?.coordinates ?? ride.departureCoordinates;
  const destinationCoords =
    ride.destinationLocation?.coordinates ?? ride.destinationCoordinates;
  const hasMap = Boolean(departureCoords?.length || destinationCoords?.length);
  const hasDriverPhoto = Boolean(ride.driver?.photo);
  const canBook = ride.availableSeats > 0 && !isDriver;
  const rideIsPast = ride.date && new Date(ride.date) < new Date();
  const canBlockDriver = !isDriver && !!user && !!ride.driver && rideIsPast;
  const canBlockPassenger = isDriver && rideIsPast;

  return (
    <div className="w-full px-6 lg:px-12 py-8">
      <h1 className="text-3xl font-bold mb-8">Détails du trajet</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:items-stretch">
        {/* Infos + conducteur + reservation */}
        <div className="flex flex-col gap-6">
          <Card className="h-full">
            <div className="mb-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xl font-semibold">
                      {ride.departure}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600">
                    <span className="text-xl">{ride.destination}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mt-6 p-4 bg-gray-50 rounded-lg">
                <div>
                  <div className="text-sm text-gray-600">Date</div>
                  <div className="font-medium">
                    {ride.date &&
                      format(new Date(ride.date), "dd MMMM yyyy", {
                        locale: fr,
                      })}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-gray-600">Heure</div>
                  <div className="font-medium">{ride.time}</div>
                </div>
                <div>
                  <div className="text-sm text-gray-600">
                    Places disponibles
                  </div>
                  <div className="font-medium">
                    {ride.availableSeats} places
                  </div>
                </div>
                <div>
                  <div className="text-sm text-gray-600">Prix par personne</div>
                  <div className="font-medium text-primary-600 text-xl">
                    {ride.price}€
                  </div>
                </div>
              </div>
            </div>

            {ride.description && (
              <div className="border-t pt-6">
                <h3 className="font-semibold mb-2">Description</h3>
                <p className="text-gray-600">{ride.description}</p>
              </div>
            )}
          </Card>

          <Card className="h-full">
            <h3 className="font-semibold mb-4">Conducteur</h3>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-16 h-16 rounded-full bg-primary-100 flex items-center justify-center overflow-hidden">
                {hasDriverPhoto ? (
                  <img
                    src={ride.driver?.photo}
                    alt="Conducteur"
                    className="w-full h-full object-cover"
                  />
                ) : null}
              </div>
              <div>
                <div className="font-medium">
                  {ride.driver
                    ? `${ride.driver.firstName} ${ride.driver.lastName}`
                    : "Conducteur"}
                </div>
                {hasDriverPhoto && (
                  <span className="inline-flex mt-2 rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-700">
                    Profil verifie
                  </span>
                )}
              </div>
            </div>
            {canBlockDriver && (
              <div className="border-t pt-4 mt-2">
                <button
                  type="button"
                  data-testid="block-driver-button"
                  onClick={handleBlock}
                  disabled={isBlocking || isBlocked}
                  className={`w-full py-2 px-4 rounded-lg text-sm font-medium transition-colors border ${
                    isBlocked
                      ? "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed"
                      : "bg-red-50 text-red-600 border-red-200 hover:bg-red-100"
                  } disabled:opacity-60`}
                >
                  {isBlocked ? "Conducteur bloqué" : isBlocking ? "Blocage en cours..." : "Bloquer le conducteur"}
                </button>
              </div>
            )}
            {/* TODO: Signalement en attente du back office admin */}
          </Card>

          {/* Passagers confirmés — visible par tous */}
          {passengers.length > 0 && (
            <Card className="h-full">
              <h3 className="font-semibold mb-4">Passagers confirmés</h3>
              <div className="space-y-3">
                {passengers.map((passenger) => (
                  <div
                    key={passenger._id}
                    className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-xs font-semibold text-primary-700">
                        {passenger.firstName[0]}
                        {passenger.lastName[0]}
                      </div>
                      <div>
                        <span className="text-sm font-medium text-gray-800">
                          {passenger.firstName} {passenger.lastName}
                        </span>
                        <span className={`ml-2 text-xs font-semibold px-2 py-0.5 rounded-full ${
                          passenger.paymentStatus === 'paid'
                            ? 'bg-green-100 text-green-700'
                            : passenger.paymentStatus === 'failed'
                            ? 'bg-red-100 text-red-600'
                            : 'bg-yellow-100 text-yellow-700'
                        }`}>
                          {passenger.paymentStatus === 'paid' ? 'Payé' : passenger.paymentStatus === 'failed' ? 'Échoué' : 'Non payé'}
                        </span>
                      </div>
                    </div>
                    {canBlockPassenger && (
                      <button
                        type="button"
                        onClick={() => handleBlockPassenger(passenger._id)}
                        disabled={blockedPassengers.has(passenger._id)}
                        className={`text-xs font-medium px-3 py-1 rounded-full border transition-colors ${
                          blockedPassengers.has(passenger._id)
                            ? "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed"
                            : "bg-red-50 text-red-600 border-red-200 hover:bg-red-100"
                        }`}
                      >
                        {blockedPassengers.has(passenger._id) ? "Bloqué" : "Bloquer"}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          )}

          <Card className="h-full">
            <h3 className="font-semibold mb-4">Réserver</h3>
            {canBook ? (
              <>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nombre de places
                  </label>
                  <select
                    value={bookingSeats}
                    onChange={(e) => setBookingSeats(Number(e.target.value))}
                    className="input-field"
                  >
                    {[...Array(Math.min(ride.availableSeats, 8))].map(
                      (_, i) => (
                        <option key={i + 1} value={i + 1}>
                          {i + 1} place{i > 0 ? "s" : ""}
                        </option>
                      ),
                    )}
                  </select>
                </div>
                <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                  <div className="flex justify-between mb-1">
                    <span className="text-sm text-gray-600">Prix unitaire</span>
                    <span className="font-medium">{ride.price}€</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold">
                    <span>Total</span>
                    <span className="text-primary-600">
                      {ride.price * bookingSeats}€
                    </span>
                  </div>
                </div>
                <Button onClick={handleBooking} className="w-full">
                  Réserver
                </Button>
              </>
            ) : (
              <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm text-gray-600">
                {isDriver
                  ? "Vous ne pouvez pas reserver votre propre trajet."
                  : "La réservation n'est plus disponible pour ce trajet."}
              </div>
            )}
          </Card>
        </div>

        {/* Carte */}
        <div className="lg:col-span-1">
          <Card className="h-full p-0 overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-6 pt-6 pb-4">
              <h3 className="font-semibold">Itineraire</h3>
              <span className="text-sm text-gray-500">Carte interactive</span>
            </div>
            {hasMap ? (
              <div className="flex-1 min-h-[24rem]">
                <RideMap
                  departureCoords={departureCoords}
                  destinationCoords={destinationCoords}
                  departureName={ride.departure}
                  destinationName={ride.destination}
                />
              </div>
            ) : (
              <div className="flex-1 min-h-[24rem] px-6 pb-6">
                <div className="h-full rounded-lg border border-dashed border-gray-200 bg-gray-50 p-6 text-sm text-gray-500">
                  Ajoutez un départ et une destination pour afficher la carte.
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* TODO: Signalement en attente du back office admin
      {ride.driver && (
        <ReportModal
          isOpen={isReportModalOpen}
          onClose={() => setIsReportModalOpen(false)}
          userId={ride.driver._id}
          userName={`${ride.driver.firstName} ${ride.driver.lastName}`}
        />
      )}
      */}
    </div>
  );
};

export default RideDetails;
