import { useState } from "react";
import { useParams } from "react-router-dom";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Card, Button, Loading } from "../../../shared/components";
import { useRideDetails } from "../hooks/useRideDetails";

const RideDetails = () => {
  const { id } = useParams<{ id: string }>();
  const { ride, loading, error, bookRide } = useRideDetails(id);
  const [bookingSeats, setBookingSeats] = useState(1);
  const canBook = !!ride && ride.availableSeats > 0;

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

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Détails du trajet</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* info du trajet */}
          <div className="lg:col-span-2">
            <Card>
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
                    <div className="text-sm text-gray-600">
                      Prix par personne
                    </div>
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
          </div>

          {/* Sidebar - Conducteur et réservation */}
          <div className="lg:col-span-1">
            <Card className="mb-6">
              <h3 className="font-semibold mb-4">Conducteur</h3>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-16 h-16 rounded-full bg-primary-100 flex items-center justify-center"></div>
                <div>
                  <div className="font-medium">
                    {ride.driver
                      ? `${ride.driver.firstName} ${ride.driver.lastName}`
                      : "Conducteur"}
                  </div>
                  <div className="flex items-center gap-1 text-sm text-gray-600">
                    <span>{ride.driver?.rating || "5.0"}</span>
                  </div>
                </div>
              </div>
            </Card>

            <Card>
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
                      <span className="text-sm text-gray-600">
                        Prix unitaire
                      </span>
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
                  La réservation n'est plus disponible pour ce trajet.
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RideDetails;
