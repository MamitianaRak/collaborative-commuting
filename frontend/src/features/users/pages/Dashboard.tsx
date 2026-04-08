import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Car,
  Ticket,
  BarChart3,
  Star,
  Calendar,
  ArrowRight,
} from "lucide-react";
import { useAuth } from "../../auth/context/AuthContext";
import { Card, Loading } from "../../../shared/components";
import { rideService } from "../../rides/services/ride.service";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import type { Ride } from "../../rides/types/ride.types";

type TabType = "rides" | "bookings";

const Dashboard = () => {
  const { user } = useAuth();
  const [myRides, setMyRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>("rides");

  useEffect(() => {
    const fetchData = async () => {
      try {
        if (user) {
          const ridesData = await rideService.getUserRides(user._id);
          setMyRides(
            Array.isArray(ridesData.ridesAsDriver)
              ? ridesData.ridesAsDriver
              : [],
          );
          // TODO: Fetch bookings when API is ready
        }
      } catch (err) {
        console.error("Erreur lors du chargement des données", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user]);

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
              <p className="text-3xl font-bold text-primary-600">0</p>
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
            onClick={() => setActiveTab("bookings")}
            className={`pb-4 px-2 font-medium transition-colors ${
              activeTab === "bookings"
                ? "border-b-2 border-primary-600 text-primary-600"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            Mes réservations
          </button>
        </div>
      </div>

      {/* Content */}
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
                        <span className="font-semibold">
                          {ride.destination}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-gray-600">
                        <span>
                          <Calendar size={14} className="inline mr-1" />
                          {ride.date &&
                            format(new Date(ride.date), "dd MMM yyyy", {
                              locale: fr,
                            })}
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

      {activeTab === "bookings" && (
        <Card>
          <div className="text-center py-12">
            <div className="flex justify-center mb-4">
              <Ticket size={48} className="text-gray-300" />
            </div>
            <p className="text-xl text-gray-600">
              Aucune réservation pour le moment
            </p>
          </div>
        </Card>
      )}
    </div>
  );
};

export default Dashboard;
