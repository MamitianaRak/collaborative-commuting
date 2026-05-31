import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Car,
  Ticket,
  BarChart3,
  Star,
  Calendar,
  ArrowRight,
  MapPin,
  Users,
  CreditCard,
} from "lucide-react";
import { useAuth } from "../../auth/context/AuthContext";
import { Card, Loading } from "../../../shared/components";
import { rideService } from "../../rides/services/ride.service";
import { userService } from "../services/user.service";
import { paymentService } from "../../rides/services/payment.service";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import type { Ride, PopulatedBooking } from "../../rides/types/ride.types";

type TabType = "rides" | "bookings";

const statusConfig: Record<string, { label: string; className: string }> = {
  confirmed: { label: "Confirmée", className: "bg-green-100 text-green-700" },
  pending: { label: "En attente", className: "bg-yellow-100 text-yellow-700" },
  cancelled: { label: "Annulée", className: "bg-red-100 text-red-600" },
};

const paymentConfig: Record<string, { label: string; className: string }> = {
  paid: { label: "Payé", className: "bg-green-100 text-green-700" },
  unpaid: { label: "Non payé", className: "bg-orange-100 text-orange-700" },
  failed: { label: "Paiement échoué", className: "bg-red-100 text-red-600" },
};

const Dashboard = () => {
  const { user } = useAuth();
  const [myRides, setMyRides] = useState<Ride[]>([]);
  const [myBookings, setMyBookings] = useState<PopulatedBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [payingBookingId, setPayingBookingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>("rides");

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      try {
        const [ridesData, bookingsData] = await Promise.all([
          rideService.getUserRides(user._id),
          userService.getUserBookings(user._id),
        ]);
        setMyRides(Array.isArray(ridesData.ridesAsDriver) ? ridesData.ridesAsDriver : []);
        setMyBookings(bookingsData.asPassenger ?? []);
      } catch (err) {
        console.error("Erreur lors du chargement des données", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user]);

  const handlePay = async (bookingId: string) => {
    setPayingBookingId(bookingId);
    try {
      const { url } = await paymentService.createCheckoutSession(bookingId);
      window.location.href = url;
    } catch (err) {
      console.error("Erreur lors du paiement", err);
      setPayingBookingId(null);
    }
  };

  if (loading) return <Loading fullScreen />;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Mon tableau de bord</h1>
        <p className="text-gray-600">Gérez vos trajets et vos réservations</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Mes trajets</p>
              <p className="text-3xl font-bold text-primary-600">
                {myRides.length}
              </p>
            </div>
            <Car size={36} className="text-primary-400" />
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Réservations</p>
              <p className="text-3xl font-bold text-primary-600">
                {myBookings.length}
              </p>
            </div>
            <Ticket size={36} className="text-primary-400" />
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Note moyenne</p>
              <p className="text-3xl font-bold text-primary-600 flex items-center gap-1">
                {user?.rating || "5.0"}{" "}
                <Star size={20} className="text-yellow-400 fill-yellow-400" />
              </p>
            </div>
            <BarChart3 size={36} className="text-primary-400" />
          </div>
        </Card>
      </div>

      {/* Tabs */}
      <div className="mb-6 border-b">
        <div className="flex gap-8">
          <button
            onClick={() => setActiveTab("rides")}
            className={`pb-4 px-2 font-medium transition-colors ${
              activeTab === "rides"
                ? "border-b-2 border-primary-600 text-primary-600"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            Mes trajets proposés
          </button>
          <button
            data-testid="dashboard-bookings-tab"
            onClick={() => setActiveTab("bookings")}
            className={`pb-4 px-2 font-medium transition-colors ${
              activeTab === "bookings"
                ? "border-b-2 border-primary-600 text-primary-600"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            Mes réservations
            {myBookings.length > 0 && (
              <span className="ml-2 bg-primary-100 text-primary-700 text-xs font-semibold px-2 py-0.5 rounded-full">
                {myBookings.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Rides tab */}
      {activeTab === "rides" && (
        <div>
          {myRides.length === 0 ? (
            <Card>
              <div className="text-center py-12">
                <div className="flex justify-center mb-4">
                  <Car size={48} className="text-gray-300" />
                </div>
                <p className="text-xl text-gray-600 mb-4">
                  Vous n&apos;avez pas encore proposé de trajet
                </p>
                <Link to="/create-ride" className="btn-primary">
                  Proposer un trajet
                </Link>
              </div>
            </Card>
          ) : (
            <div className="grid gap-6">
              {myRides.map((ride) => (
                <Card key={ride._id}>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-semibold">{ride.departure}</span>
                        <ArrowRight size={16} className="text-gray-400" />
                        <span className="font-semibold">{ride.destination}</span>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-gray-600">
                        <span>
                          <Calendar size={14} className="inline mr-1" />
                          {ride.date &&
                            format(new Date(ride.date), "dd MMM yyyy", { locale: fr })}
                        </span>
                        <span className="text-primary-600 font-medium">
                          {ride.price}€
                        </span>
                      </div>
                    </div>
                    <Link to={`/rides/${ride._id}`} className="btn-outline">
                      Voir détails
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Bookings tab */}
      {activeTab === "bookings" && (
        <div>
          {myBookings.length === 0 ? (
            <Card>
              <div className="text-center py-12">
                <div className="flex justify-center mb-4">
                  <Ticket size={48} className="text-gray-300" />
                </div>
                <p className="text-xl text-gray-600 mb-2">
                  Aucune réservation pour le moment
                </p>
                <p className="text-gray-500 text-sm">
                  Recherchez un trajet et réservez votre place.
                </p>
                <Link to="/search" className="btn-primary mt-4 inline-block">
                  Rechercher un trajet
                </Link>
              </div>
            </Card>
          ) : (
            <div className="grid gap-4">
              {myBookings.map((booking) => {
                const status = statusConfig[booking.status] ?? statusConfig.confirmed;
                const payment = paymentConfig[booking.paymentStatus ?? "unpaid"];
                const date = booking.ride?.date
                  ? format(new Date(booking.ride.date), "dd MMM yyyy", { locale: fr })
                  : "—";
                const driver = booking.ride?.driver;
                const isPaying = payingBookingId === booking._id;

                return (
                  <Card key={booking._id}>
                    <div className="flex justify-between items-start gap-4">
                      <div className="flex-1 min-w-0">
                        {/* Route */}
                        <div className="flex items-center gap-2 mb-2">
                          <MapPin size={14} className="text-primary-500 shrink-0" />
                          <span className="font-semibold truncate">
                            {booking.ride.departure}
                          </span>
                          <ArrowRight size={14} className="text-gray-400 shrink-0" />
                          <span className="font-semibold truncate">
                            {booking.ride.destination}
                          </span>
                        </div>

                        {/* Meta */}
                        <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 mb-2">
                          <span className="flex items-center gap-1">
                            <Calendar size={13} />
                            {date}
                          </span>
                          <span className="flex items-center gap-1">
                            <Users size={13} />
                            {booking.seats} place{booking.seats > 1 ? "s" : ""}
                          </span>
                          <span className="font-semibold text-primary-600">
                            {booking.ride.price * booking.seats} €
                          </span>
                        </div>

                        {/* Driver */}
                        {driver && (
                          <p className="text-sm text-gray-500">
                            Conducteur :{" "}
                            <span className="font-medium text-gray-700">
                              {driver.firstName} {driver.lastName}
                            </span>
                            {driver.rating != null && (
                              <span className="ml-1 text-yellow-600">
                                ★ {driver.rating.toFixed(1)}
                              </span>
                            )}
                          </p>
                        )}
                      </div>

                      {/* Right column */}
                      <div className="flex flex-col items-end gap-3 shrink-0">
                        <div className="flex gap-2">
                          <span className={`text-xs font-semibold px-2 py-1 rounded-full ${status.className}`}>
                            {status.label}
                          </span>
                          <span className={`text-xs font-semibold px-2 py-1 rounded-full ${payment.className}`}>
                            {payment.label}
                          </span>
                        </div>
                        <div className="flex gap-2 w-full justify-end flex-wrap">
                          <Link to={`/reservations/${booking._id}`} className="btn-outline text-sm">
                            Détails
                          </Link>
                          <Link to={`/rides/${booking.ride._id}`} className="btn-outline text-sm">
                            Voir le trajet
                          </Link>
                          {booking.paymentStatus !== "paid" && booking.status !== "cancelled" && (
                            <button
                              data-testid="pay-button"
                              onClick={() => handlePay(booking._id)}
                              disabled={isPaying}
                              className="btn-primary text-sm flex items-center gap-1"
                            >
                              <CreditCard size={14} />
                              {isPaying ? "Redirection..." : "Payer"}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Dashboard;
