import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import type { StackNavigationProp } from "@react-navigation/stack";
import { CalendarDays, Clock3, MapPin, MessageCircle, Users } from "lucide-react-native";
import { rideService } from "../services/ride.service";
import { reportService } from "../../users/services/report.service";
import type { Ride } from "../types/ride.types";
import type { RootStackParamList } from "../../../navigation/RootNavigator";
import { LocationMapModal } from "../components/LocationMapModal";
import { colors } from "../../../shared/theme";
import { useAuth } from "../../auth/context/AuthContext";
import { peerService } from "../../messages/services/message.service";

type RideDetailsRoute = RouteProp<RootStackParamList, "RideDetails">;
type RideDetailsNav = StackNavigationProp<RootStackParamList>;

const formatDate = (value?: string): string => {
  if (!value) return "Date inconnue";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
};

export const RideDetailsScreen: React.FC = () => {
  const route = useRoute<RideDetailsRoute>();
  const navigation = useNavigation<RideDetailsNav>();
  const { rideId } = route.params;
  const { user } = useAuth();

  const [ride, setRide] = useState<Ride | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isMapVisible, setIsMapVisible] = useState(false);
  // TODO: const [isReportVisible, setIsReportVisible] = useState(false);
  const [isBlocking, setIsBlocking] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const [passengers, setPassengers] = useState<Array<{ _id: string; firstName: string; lastName: string; photo?: string }>>([]);
  const [blockedPassengers, setBlockedPassengers] = useState<Set<string>>(new Set());
  const [bookingSeats, setBookingSeats] = useState(1);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [isBooking, setIsBooking] = useState(false);
  const [booked, setBooked] = useState(false);

  useEffect(() => {
    let mounted = true;

    const fetchRide = async () => {
      setIsLoading(true);
      setApiError(null);
      try {
        const data = await rideService.getRideById(rideId);
        if (mounted) {
          setRide(data);
        }
      } catch {
        if (mounted) {
          setApiError("Impossible de charger les details du trajet.");
          setRide(null);
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    };

    fetchRide();

    return () => {
      mounted = false;
    };
  }, [rideId]);

  const driverName = useMemo(() => {
    if (!ride?.driver) return "Conducteur";
    return `${ride.driver.firstName} ${ride.driver.lastName}`;
  }, [ride]);

  const handleBlock = async () => {
    if (!ride?.driver?._id) return;
    setIsBlocking(true);
    try {
      await reportService.blockUser(ride.driver._id);
      setIsBlocked(true);
      Alert.alert("Succès", "Utilisateur bloqué avec succès");
    } catch {
      Alert.alert("Erreur", "Impossible de bloquer cet utilisateur");
    } finally {
      setIsBlocking(false);
    }
  };

  const departureCoords = useMemo(() => {
    return ride?.departureLocation?.coordinates ?? ride?.departureCoordinates;
  }, [ride]);

  const destinationCoords = useMemo(() => {
    return (
      ride?.destinationLocation?.coordinates ?? ride?.destinationCoordinates
    );
  }, [ride]);

  const mapDeparture = useMemo(() => {
    if (!departureCoords || departureCoords.length < 2) return null;
    return { latitude: departureCoords[1], longitude: departureCoords[0] };
  }, [departureCoords]);

  const mapDestination = useMemo(() => {
    if (!destinationCoords || destinationCoords.length < 2) return null;
    return { latitude: destinationCoords[1], longitude: destinationCoords[0] };
  }, [destinationCoords]);

  const isDriver = Boolean(
    user && ride?.driver?._id && user._id === ride.driver._id
  );
  const canBook = (ride?.availableSeats ?? 0) > 0 && !isDriver;

  const handleContactDriver = async () => {
    if (!ride?.driver?._id) return;
    const driverPeerId = await peerService.getPeerByUserId(ride.driver._id);
    const driverName = `${ride.driver.firstName} ${ride.driver.lastName}`.trim();
    if (driverPeerId) {
      navigation.navigate("Chat", { peerId: driverPeerId, peerName: driverName });
    } else {
      Alert.alert("Indisponible", "Le conducteur n'est pas connecté pour le moment.");
    }
  };
  const maxSeats = ride ? Math.min(ride.availableSeats, 8) : 0;
  const rideIsPast = ride?.date && new Date(ride.date) < new Date();
  const canBlockPassenger = isDriver && rideIsPast;

  useEffect(() => {
    if (!rideId) return;
    rideService.getPassengers(rideId).then(setPassengers).catch(() => {});
  }, [rideId]);

  const handleBlockPassenger = async (passengerId: string) => {
    try {
      await reportService.blockUser(passengerId);
      setBlockedPassengers((prev) => new Set(prev).add(passengerId));
      Alert.alert("Succès", "Passager bloqué avec succès");
    } catch {
      Alert.alert("Erreur", "Impossible de bloquer ce passager");
    }
  };

  const handleBooking = async () => {
    if (!ride || !canBook) {
      if (isDriver) {
        Alert.alert(
          "Reservation",
          "Vous ne pouvez pas reserver votre propre trajet."
        );
      }
      return;
    }

    setIsBooking(true);
    setBookingError(null);

    try {
      await rideService.bookRide(ride._id, bookingSeats);
      const refreshed = await rideService.getRideById(ride._id);
      setRide(refreshed);
      setBooked(true);
      Alert.alert("Reservation", "Reservation effectuee avec succes.");
    } catch (error) {
      const errorMsg =
        error instanceof Error ? error.message : "Erreur inconnue";
      setBookingError(`Impossible de reserver. ${errorMsg}`);
    } finally {
      setIsBooking(false);
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.centeredScreen}>
        <ActivityIndicator color={colors.primary[600]} size="large" />
        <Text style={styles.loadingText}>Chargement du trajet...</Text>
      </SafeAreaView>
    );
  }

  if (apiError || !ride) {
    return (
      <SafeAreaView style={styles.centeredScreen}>
        <Text style={styles.errorText}>
          {apiError ?? "Trajet introuvable."}
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.screenTitle}>Details du trajet</Text>

        <View style={styles.card}>
          <View style={styles.routeRow}>
            <MapPin size={16} color={colors.primary[600]} />
            <Text style={styles.routeText}>{ride.departure}</Text>
          </View>
          <View style={styles.routeRow}>
            <MapPin size={16} color={colors.gray[400]} />
            <Text style={styles.routeText}>{ride.destination}</Text>
          </View>

          <View style={styles.metaGrid}>
            <View style={styles.metaItem}>
              <CalendarDays size={14} color={colors.gray[500]} />
              <Text style={styles.metaLabel}>Date</Text>
              <Text style={styles.metaValue}>{formatDate(ride.date)}</Text>
            </View>
            <View style={styles.metaItem}>
              <Clock3 size={14} color={colors.gray[500]} />
              <Text style={styles.metaLabel}>Heure</Text>
              <Text style={styles.metaValue}>{ride.time}</Text>
            </View>
            <View style={styles.metaItem}>
              <Users size={14} color={colors.gray[500]} />
              <Text style={styles.metaLabel}>Places</Text>
              <Text style={styles.metaValue}>{ride.availableSeats}</Text>
            </View>
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>Prix</Text>
              <Text style={styles.priceValue}>{ride.price} EUR</Text>
            </View>
          </View>

          {(mapDeparture || mapDestination) && (
            <Pressable
              onPress={() => setIsMapVisible(true)}
              style={styles.mapButton}
            >
              <Text style={styles.mapButtonText}>Voir la carte</Text>
            </Pressable>
          )}

          {ride.description ? (
            <View style={styles.descriptionBlock}>
              <Text style={styles.descriptionTitle}>Description</Text>
              <Text style={styles.descriptionText}>{ride.description}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Conducteur</Text>
          <View style={styles.driverRow}>
            <View style={styles.driverAvatar}>
              {ride.driver?.photo ? (
                <Image
                  source={{ uri: ride.driver.photo }}
                  style={styles.driverAvatarImage}
                />
              ) : null}
            </View>
            <View style={styles.driverInfo}>
              <Text style={styles.driverName}>{driverName}</Text>
            </View>
          </View>
          {!isDriver && user ? (
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={[styles.blockButton, isBlocked && styles.blockButtonDisabled]}
                onPress={handleBlock}
                disabled={isBlocking || isBlocked}
                activeOpacity={0.7}
              >
                <Text style={styles.blockButtonText}>
                  {isBlocked ? "Bloqué" : isBlocking ? "Blocage..." : "Bloquer cet utilisateur"}
                </Text>
              </TouchableOpacity>
              {/* TODO: Signalement en attente du back office admin
              <TouchableOpacity
                style={styles.reportButton}
                onPress={() => setIsReportVisible(true)}
                activeOpacity={0.7}
              >
                <Text style={styles.reportButtonText}>Signaler ce conducteur</Text>
              </TouchableOpacity>
              */}
            </View>
          ) : null}
        </View>

<<<<<<< HEAD
        {booked && !isDriver && (
          <Pressable style={styles.contactButton} onPress={handleContactDriver}>
            <MessageCircle size={18} color={colors.white} />
            <Text style={styles.contactButtonText}>Contacter le conducteur</Text>
          </Pressable>
=======
        {passengers.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Passagers confirmés</Text>
            {passengers.map((passenger) => (
              <View key={passenger._id} style={styles.passengerRow}>
                <View style={styles.passengerAvatar}>
                  <Text style={styles.passengerInitials}>
                    {passenger.firstName[0]}{passenger.lastName[0]}
                  </Text>
                </View>
                <Text style={styles.passengerName}>
                  {passenger.firstName} {passenger.lastName}
                </Text>
                {canBlockPassenger && (
                  <TouchableOpacity
                    onPress={() => handleBlockPassenger(passenger._id)}
                    disabled={blockedPassengers.has(passenger._id)}
                  >
                    <Text style={[
                      styles.blockPassengerText,
                      blockedPassengers.has(passenger._id) && styles.blockPassengerTextDisabled,
                    ]}>
                      {blockedPassengers.has(passenger._id) ? "Bloqué" : "Bloquer"}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </View>
>>>>>>> origin/main
        )}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Reservation</Text>

          {canBook ? (
            <View style={styles.bookingBlock}>
              <Text style={styles.metaLabel}>Nombre de places</Text>
              <View style={styles.seatRow}>
                <Pressable
                  disabled={bookingSeats <= 1}
                  onPress={() =>
                    setBookingSeats((prev) => Math.max(1, prev - 1))
                  }
                  style={[
                    styles.seatButton,
                    bookingSeats <= 1 && styles.seatButtonDisabled,
                  ]}
                >
                  <Text style={styles.seatButtonText}>-</Text>
                </Pressable>
                <Text style={styles.seatCount}>{bookingSeats}</Text>
                <Pressable
                  disabled={bookingSeats >= maxSeats}
                  onPress={() =>
                    setBookingSeats((prev) => Math.min(maxSeats, prev + 1))
                  }
                  style={[
                    styles.seatButton,
                    bookingSeats >= maxSeats && styles.seatButtonDisabled,
                  ]}
                >
                  <Text style={styles.seatButtonText}>+</Text>
                </Pressable>
              </View>

              <View style={styles.priceRow}>
                <Text style={styles.metaLabel}>Total</Text>
                <Text style={styles.totalPrice}>
                  {ride.price * bookingSeats} EUR
                </Text>
              </View>

              {bookingError ? (
                <Text style={styles.errorText}>{bookingError}</Text>
              ) : null}

              <Pressable
                disabled={isBooking}
                onPress={handleBooking}
                style={[
                  styles.bookButton,
                  isBooking && styles.bookButtonDisabled,
                ]}
              >
                <Text style={styles.bookButtonText}>
                  {isBooking ? "Reservation..." : "Reserver"}
                </Text>
              </Pressable>
            </View>
          ) : (
            <Text style={styles.emptyText}>
              {isDriver
                ? "Vous ne pouvez pas reserver votre propre trajet."
                : "Aucune place disponible pour ce trajet."}
            </Text>
          )}
        </View>
      </ScrollView>

      <LocationMapModal
        visible={isMapVisible}
        title="Itineraire"
        departureCoordinates={mapDeparture}
        destinationCoordinates={mapDestination}
        onClose={() => setIsMapVisible(false)}
      />

      {/* TODO: Signalement en attente du back office admin
      {ride.driver?._id ? (
        <ReportBottomSheet
          visible={isReportVisible}
          onClose={() => setIsReportVisible(false)}
          userId={ride.driver._id}
          userName={driverName}
        />
      ) : null}
      */}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.gray[50],
  },
  content: {
    padding: 16,
    gap: 14,
    paddingBottom: 24,
  },
  screenTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: colors.gray[900],
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.gray[200],
    padding: 14,
    gap: 10,
  },
  routeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  routeText: {
    fontSize: 16,
    color: colors.gray[900],
    fontWeight: "600",
    flex: 1,
  },
  metaGrid: {
    marginTop: 6,
    borderTopWidth: 1,
    borderTopColor: colors.gray[200],
    paddingTop: 12,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  metaItem: {
    width: "47%",
    backgroundColor: colors.gray[50],
    borderRadius: 10,
    padding: 10,
    gap: 2,
  },
  metaLabel: {
    fontSize: 12,
    color: colors.gray[600],
  },
  metaValue: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.gray[900],
  },
  priceValue: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.primary[700],
  },
  descriptionBlock: {
    marginTop: 4,
    borderTopWidth: 1,
    borderTopColor: colors.gray[200],
    paddingTop: 12,
  },
  descriptionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.gray[900],
    marginBottom: 6,
  },
  descriptionText: {
    fontSize: 14,
    color: colors.gray[700],
    lineHeight: 20,
  },
  mapButton: {
    marginTop: 6,
    backgroundColor: colors.gray[100],
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: "center",
  },
  mapButtonText: {
    color: colors.gray[800],
    fontWeight: "700",
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.gray[900],
  },
  driverRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  driverAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.gray[200],
    overflow: "hidden",
  },
  driverAvatarImage: {
    width: "100%",
    height: "100%",
  },
  driverInfo: {
    flex: 1,
    gap: 4,
  },
  driverName: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.gray[900],
  },
  driverRating: {
    fontSize: 14,
    color: colors.gray[600],
  },
  bookingBlock: {
    gap: 10,
  },
  seatRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 6,
  },
  seatButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary[600],
    alignItems: "center",
    justifyContent: "center",
  },
  seatButtonDisabled: {
    backgroundColor: colors.gray[300],
  },
  seatButtonText: {
    color: colors.white,
    fontSize: 18,
    fontWeight: "700",
  },
  seatCount: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.gray[900],
  },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
  },
  totalPrice: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.primary[700],
  },
  contactButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.primary[700],
    borderRadius: 12,
    paddingVertical: 14,
  },
  contactButtonText: {
    color: colors.white,
    fontWeight: "700",
    fontSize: 15,
  },
  bookButton: {
    marginTop: 8,
    backgroundColor: colors.primary[600],
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  bookButtonDisabled: {
    backgroundColor: colors.gray[300],
  },
  bookButtonText: {
    color: colors.white,
    fontWeight: "700",
  },
  emptyText: {
    color: colors.gray[600],
    fontSize: 14,
  },
  centeredScreen: {
    flex: 1,
    backgroundColor: colors.gray[50],
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    gap: 12,
  },
  loadingText: {
    color: colors.gray[600],
    fontSize: 14,
  },
  errorText: {
    color: colors.danger,
    textAlign: "center",
    fontSize: 14,
  },
  reportButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingVertical: 4,
  },
  reportButtonText: {
    fontSize: 12,
    color: colors.gray[500],
  },
  actionRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.gray[200],
  },
  blockButton: {
    marginTop: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#fecaca",
    backgroundColor: "#fff1f2",
    alignItems: "center",
  },
  blockButtonDisabled: {
    borderColor: colors.gray[200],
    backgroundColor: colors.gray[100],
  },
  blockButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.danger,
  },
  passengerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[100],
    gap: 10,
  },
  passengerAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary[100],
    alignItems: "center",
    justifyContent: "center",
  },
  passengerInitials: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.primary[600],
  },
  passengerName: {
    flex: 1,
    fontSize: 14,
    color: colors.gray[800],
  },
  blockPassengerText: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.danger,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#fecaca",
    backgroundColor: "#fff1f2",
    overflow: "hidden",
  },
  blockPassengerTextDisabled: {
    color: colors.gray[400],
    borderColor: colors.gray[200],
    backgroundColor: colors.gray[100],
  },
});
