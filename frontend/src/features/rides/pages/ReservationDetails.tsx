import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import {
  ArrowRight,
  Calendar,
  Clock,
  CreditCard,
  MapPin,
  Users,
} from "lucide-react";
import { Card, Loading } from "../../../shared/components";
import { userService } from "../../users/services/user.service";
import { reportService } from "../../users/services/report.service";
import { paymentService } from "../services/payment.service";
import type { PopulatedBooking } from "../types/ride.types";
import { useAuth } from "../../auth/context/AuthContext";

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

const ReservationDetails = () => {
  const { bookingId } = useParams<{ bookingId: string }>();
  const { user } = useAuth();
  const [booking, setBooking] = useState<PopulatedBooking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [isBlocking, setIsBlocking] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);

  useEffect(() => {
    const loadBooking = async () => {
      if (!user || !bookingId) {
        setError("Réservation introuvable");
        setLoading(false);
        return;
      }
      try {
        const data = await userService.getUserBookings(user._id);
        const found = data.asPassenger.find((b) => b._id === bookingId);
        if (found) {
          setBooking(found);
        } else {
          setError("Réservation introuvable");
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        setError(`Impossible de charger la réservation. ${message}`);
      } finally {
        setLoading(false);
      }
    };
    loadBooking();
  }, [user, bookingId]);

  const handleBlock = async () => {
    if (!booking?.ride?.driver?._id) return;
    setIsBlocking(true);
    try {
      await reportService.blockUser(booking.ride.driver._id);
      setIsBlocked(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur inconnue";
      setError(`Erreur lors du blocage: ${message}`);
    } finally {
      setIsBlocking(false);
    }
  };

  const handlePay = async () => {
    if (!booking) return;
    setPaying(true);
    try {
      const { url } = await paymentService.createCheckoutSession(booking._id);
      window.location.href = url;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur inconnue";
      setError(`Erreur lors du paiement: ${message}`);
      setPaying(false);
    }
  };

  if (loading) return <Loading fullScreen />;

  if (error || !booking) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center text-red-600 mb-6">{error}</div>
        <Link to="/dashboard" className="btn-primary">
          Retour au dashboard
        </Link>
      </div>
    );
  }

  const status = statusConfig[booking.status] ?? statusConfig.confirmed;
  const payment = paymentConfig[booking.paymentStatus ?? "unpaid"];
  const date = booking.ride?.date
    ? format(new Date(booking.ride.date), "dd MMMM yyyy", { locale: fr })
    : "—";
  const driver = booking.ride?.driver;
  const totalAmount = booking.ride.price * booking.seats;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Détails de la réservation</h1>
        <Link to="/dashboard" className="text-primary-600 hover:underline">
          ← Retour au dashboard
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Status badges */}
          <Card>
            <div className="flex gap-4">
              <span className={`px-4 py-2 rounded-full font-semibold ${status.className}`}>
                {status.label}
              </span>
              <span className={`px-4 py-2 rounded-full font-semibold ${payment.className}`}>
                {payment.label}
              </span>
            </div>
          </Card>

          {/* Route & Date */}
          <Card>
            <h3 className="font-semibold mb-4">Trajet</h3>
            <div className="flex items-center gap-3 mb-4">
              <MapPin size={20} className="text-primary-600" />
              <span className="font-semibold">{booking.ride.departure}</span>
              <ArrowRight size={18} className="text-gray-400" />
              <span className="font-semibold">{booking.ride.destination}</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-gray-600">
              <Calendar size={16} />
              <span>{date}</span>
              <Clock size={16} />
              <span>{booking.ride.time}</span>
            </div>
          </Card>

          {/* Driver info */}
          {driver && (
            <Card>
              <h3 className="font-semibold mb-4">Conducteur</h3>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center font-semibold text-primary-700">
                  {driver.firstName[0]}
                  {driver.lastName[0]}
                </div>
                <div>
                  <div className="font-semibold">
                    {driver.firstName} {driver.lastName}
                  </div>
                  {driver.rating != null && (
                    <div className="text-sm text-gray-600">
                      ★ {driver.rating.toFixed(1)} ({driver.ratingCount} avis)
                    </div>
                  )}
                </div>
              </div>
              {booking.status === "confirmed" &&
                booking.ride?.date &&
                new Date(booking.ride.date) < new Date() && (
                  <div className="border-t mt-4 pt-4">
                    <button
                      type="button"
                      onClick={handleBlock}
                      disabled={isBlocking || isBlocked}
                      className="text-sm text-red-600 hover:text-red-700 disabled:opacity-50 transition-colors"
                    >
                      {isBlocked
                        ? "Conducteur bloqué"
                        : isBlocking
                          ? "Blocage..."
                          : "Bloquer le conducteur"}
                    </button>
                  </div>
                )}
            </Card>
          )}

          {/* Booking details */}
          <Card>
            <h3 className="font-semibold mb-4">Détails de la réservation</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-600 flex items-center gap-2">
                  <Users size={16} />
                  Places réservées
                </span>
                <span className="font-semibold">
                  {booking.seats} place{booking.seats > 1 ? "s" : ""}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Prix par place</span>
                <span className="font-semibold">{booking.ride.price}€</span>
              </div>
              <div className="border-t pt-3 flex justify-between items-center">
                <span className="font-semibold">Total</span>
                <span className="text-2xl font-bold text-primary-600">
                  {totalAmount}€
                </span>
              </div>
            </div>
          </Card>
        </div>

        {/* Sidebar - Payment action */}
        <div>
          <Card>
            <h3 className="font-semibold mb-4">Paiement</h3>
            {booking.paymentStatus === "paid" ? (
              <div className="text-center py-6">
                <div className="text-green-600 text-4xl mb-2">✓</div>
                <p className="text-green-700 font-semibold">Payé</p>
              </div>
            ) : (
              <>
                <p className="text-sm text-gray-600 mb-4">
                  Montant restant à payer :
                </p>
                <div className="text-3xl font-bold text-primary-600 mb-6">
                  {totalAmount}€
                </div>
                <button
                  onClick={handlePay}
                  disabled={paying}
                  className="w-full btn-primary flex items-center justify-center gap-2"
                >
                  <CreditCard size={18} />
                  {paying ? "Redirection..." : "Payer maintenant"}
                </button>
              </>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ReservationDetails;
