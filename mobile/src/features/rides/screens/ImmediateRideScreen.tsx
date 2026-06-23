import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Location from "expo-location";
import { Zap, X } from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import type { NavigationProp } from "@react-navigation/native";
import { useStripe } from "@stripe/stripe-react-native";
import { rideRequestService } from "../services/rideRequest.service";
import { paymentService } from "../services/payment.service";
import { LocationPicker } from "../components/LocationPicker";
import type { RideRequest } from "../types/ride-request.types";
import type { RootStackParamList } from "../../../navigation/RootNavigator";
import { colors } from "../../../shared/theme";

const POLL_INTERVAL_MS = 5000;

export const ImmediateRideScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();

  const [departure, setDeparture] = useState("");
  const [destination, setDestination] = useState("");
  const [destinationCoords, setDestinationCoords] = useState<[number, number] | null>(null);
  const [pickupCoords, setPickupCoords] = useState<[number, number] | null>(null);
  const [locLoading, setLocLoading] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [rideRequest, setRideRequest] = useState<RideRequest | null>(null);

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const { initPaymentSheet, presentPaymentSheet } = useStripe();

  // Get current GPS position on mount, then reverse geocode to get a readable address
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission refusée", "La géolocalisation est nécessaire pour ce service.");
        setLocLoading(false);
        return;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const { latitude, longitude } = loc.coords;
      setPickupCoords([longitude, latitude]);

      try {
        const res = await globalThis.fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&accept-language=fr`,
          { headers: { "User-Agent": "CovoitHub/1.0 (mobile)" } }
        );
        const data = await res.json();
        const name =
          data.address?.suburb ??
          data.address?.city_district ??
          data.address?.town ??
          data.address?.city ??
          data.display_name?.split(",")[0] ??
          "Ma position actuelle";
        setDeparture(name);
      } catch {
        setDeparture("Ma position actuelle");
      }

      setLocLoading(false);
    })();
  }, []);

  // Poll for status changes once a request is created (pending or proposed)
  useEffect(() => {
    if (!rideRequest || (rideRequest.status !== "pending" && rideRequest.status !== "proposed")) return;

    pollRef.current = setInterval(async () => {
      try {
        const updated = await rideRequestService.getStatus(rideRequest._id);
        setRideRequest(updated);
        if (updated.status !== "pending" && updated.status !== "proposed") {
          clearInterval(pollRef.current!);
        }
      } catch {
        // silently ignore polling errors
      }
    }, POLL_INTERVAL_MS);

    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [rideRequest?._id, rideRequest?.status]);

  const handleSubmit = async () => {
    if (!pickupCoords) {
      Alert.alert("Erreur", "Position GPS non disponible");
      return;
    }
    if (!destination.trim()) {
      Alert.alert("Erreur", "Veuillez indiquer votre destination");
      return;
    }
    setSubmitting(true);
    try {
      const req = await rideRequestService.create({
        departure,
        destination: destination.trim(),
        pickupCoordinates: pickupCoords,
        ...(destinationCoords && { destinationCoordinates: destinationCoords }),
        seats: 1,
      });
      setRideRequest(req);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        "Impossible de créer la demande";
      Alert.alert("Erreur", Array.isArray(msg) ? msg[0] : msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async () => {
    if (!rideRequest) return;
    try {
      await rideRequestService.cancel(rideRequest._id);
      setRideRequest(null);
    } catch {
      Alert.alert("Erreur", "Impossible d'annuler la demande");
    }
  };

  const handleConfirm = async () => {
    if (!rideRequest) return;
    setConfirming(true);
    try {
      const confirmed = await rideRequestService.confirm(rideRequest._id);
      setRideRequest(confirmed);

      const bookingId = confirmed.booking;
      if (!bookingId) {
        Alert.alert("Erreur", "Réservation introuvable");
        return;
      }

      const { clientSecret } = await paymentService.createPaymentIntent(bookingId);
      const { error: initError } = await initPaymentSheet({
        merchantDisplayName: "CovoitHub",
        paymentIntentClientSecret: clientSecret,
      });
      if (initError) {
        Alert.alert("Erreur paiement", initError.message);
        return;
      }

      const { error: payError } = await presentPaymentSheet();
      if (payError) {
        if (payError.code !== "Canceled") {
          Alert.alert("Paiement échoué", payError.message);
        }
        return;
      }

      const rideId = typeof confirmed.ride === "string"
        ? confirmed.ride
        : (confirmed.ride as { _id: string } | undefined)?._id;
      if (rideId) {
        navigation.navigate("RideDetails", { rideId });
      }
    } catch {
      Alert.alert("Erreur", "Impossible de confirmer la proposition");
    } finally {
      setConfirming(false);
    }
  };

  const handleReject = async () => {
    if (!rideRequest) return;
    try {
      const reset = await rideRequestService.reject(rideRequest._id);
      setRideRequest(reset);
    } catch {
      Alert.alert("Erreur", "Impossible de refuser la proposition");
    }
  };

  // ── Accepted state ──────────────────────────────────
  if (rideRequest?.status === "accepted" && rideRequest.acceptedBy) {
    const driver = rideRequest.acceptedBy;
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.successCard}>
            <Zap size={40} color={colors.success ?? "#16a34a"} />
            <Text style={styles.successTitle}>Conducteur trouvé !</Text>
            <Text style={styles.successDriver}>
              {driver.firstName} {driver.lastName}
            </Text>
            <Text style={styles.successSub}>
              {departure} → {rideRequest.destination}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => {
              const rideId = typeof rideRequest.ride === "string"
                ? rideRequest.ride
                : (rideRequest.ride as { _id: string } | undefined)?._id;
              if (rideId) {
                navigation.navigate("RideDetails", { rideId });
              }
            }}
          >
            <Text style={styles.primaryButtonText}>Voir les détails du trajet</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ── Proposed state ──────────────────────────────────
  if (rideRequest?.status === "proposed" && rideRequest.proposedBy) {
    const driver = rideRequest.proposedBy;
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.proposalCard}>
            <Text style={styles.proposalTitle}>Un conducteur vous propose</Text>
            <View style={styles.driverRow}>
              <View style={styles.driverAvatar}>
                <Text style={styles.driverAvatarText}>
                  {driver.firstName?.charAt(0).toUpperCase() ?? "?"}
                </Text>
              </View>
              <View>
                <Text style={styles.driverName}>
                  {driver.firstName ?? ""} {driver.lastName ?? ""}
                </Text>
              </View>
            </View>
            <View style={styles.proposalDetails}>
              <View style={styles.proposalDetail}>
                <Text style={styles.proposalDetailLabel}>Prix proposé</Text>
                <Text style={styles.proposalDetailValue}>
                  {rideRequest.proposedPrice} €
                </Text>
              </View>
              <View style={styles.proposalDetail}>
                <Text style={styles.proposalDetailLabel}>Places</Text>
                <Text style={styles.proposalDetailValue}>
                  {rideRequest.proposedSeats}
                </Text>
              </View>
            </View>
            <Text style={styles.proposalRoute}>
              {rideRequest.departure} → {rideRequest.destination}
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.primaryButton, confirming && styles.disabledButton]}
            onPress={handleConfirm}
            disabled={confirming}
          >
            {confirming ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.primaryButtonText}>Accepter et payer</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.rejectButton}
            onPress={handleReject}
            disabled={confirming}
          >
            <X size={16} color={colors.danger} />
            <Text style={styles.rejectButtonText}>Refuser</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ── Expired / cancelled state ────────────────────────
  if (rideRequest && (rideRequest.status === "expired" || rideRequest.status === "cancelled")) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.content}>
          <Text style={styles.expiredText}>
            {rideRequest.status === "expired"
              ? "Aucun conducteur disponible. Veuillez réessayer."
              : "Demande annulée."}
          </Text>
          <TouchableOpacity style={styles.primaryButton} onPress={() => setRideRequest(null)}>
            <Text style={styles.primaryButtonText}>Nouvelle demande</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ── Waiting state (polling) ──────────────────────────
  if (rideRequest?.status === "pending") {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.content}>
          <ActivityIndicator size="large" color={colors.primary[600]} />
          <Text style={styles.waitingText}>Recherche d'un conducteur…</Text>
          <Text style={styles.waitingSub}>
            {departure} → {rideRequest.destination}
          </Text>
          <TouchableOpacity style={styles.cancelButton} onPress={handleCancel}>
            <X size={16} color={colors.danger} />
            <Text style={styles.cancelButtonText}>Annuler la demande</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ── Form state ───────────────────────────────────────
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.pageTitle}>Trajet immédiat</Text>
        <Text style={styles.pageSubtitle}>
          Partagez votre position et trouvez un conducteur maintenant
        </Text>

        {locLoading ? (
          <ActivityIndicator color={colors.primary[600]} style={{ marginBottom: 16 }} />
        ) : (
          <LocationPicker
            label="Départ"
            value={departure}
            placeholder="Ma position actuelle"
            onLocationChange={(name, coords) => {
              setDeparture(name);
              setPickupCoords(coords);
            }}
            onInputChange={(name) => {
              setDeparture(name);
            }}
          />
        )}

        <LocationPicker
          label="Destination *"
          value={destination}
          placeholder="Où voulez-vous aller ?"
          onLocationChange={(name, coords) => {
            setDestination(name);
            setDestinationCoords(coords);
          }}
          onInputChange={(name) => {
            setDestination(name);
            setDestinationCoords(null);
          }}
        />

        <TouchableOpacity
          style={[styles.primaryButton, (submitting || locLoading) && styles.disabledButton]}
          onPress={handleSubmit}
          disabled={submitting || locLoading}
          testID="submit-button"
        >
          {submitting ? (
            <ActivityIndicator color="white" />
          ) : (
            <>
              <Zap size={18} color="white" />
              <Text style={styles.primaryButtonText}>Demander maintenant</Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.gray[50] },
  content: { padding: 20, paddingBottom: 40 },
  pageTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: colors.gray[900],
    marginBottom: 4,
  },
  pageSubtitle: {
    fontSize: 14,
    color: colors.gray[500],
    marginBottom: 24,
  },
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 6,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.gray[700],
  },
  input: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.gray[200],
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.gray[900],
    marginBottom: 16,
  },
  inputSmall: { width: 100 },
  primaryButton: {
    backgroundColor: colors.primary[600],
    borderRadius: 12,
    paddingVertical: 15,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 8,
  },
  disabledButton: { opacity: 0.5 },
  primaryButtonText: { color: "white", fontSize: 16, fontWeight: "700" },
  waitingText: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.gray[800],
    textAlign: "center",
    marginTop: 20,
    marginBottom: 8,
  },
  waitingSub: {
    fontSize: 14,
    color: colors.gray[500],
    textAlign: "center",
    marginBottom: 24,
  },
  cancelButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#fecaca",
    backgroundColor: "#fff1f2",
    marginTop: 8,
  },
  cancelButtonText: { color: colors.danger, fontWeight: "600", fontSize: 14 },
  successCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    marginBottom: 24,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  successTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: colors.success ?? "#16a34a",
    marginTop: 12,
    marginBottom: 4,
  },
  successDriver: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.gray[800],
    marginBottom: 4,
  },
  successSub: { fontSize: 14, color: colors.gray[500] },
  expiredText: {
    fontSize: 16,
    color: colors.gray[600],
    textAlign: "center",
    marginBottom: 24,
    marginTop: 40,
  },
  proposalCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  proposalTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: colors.gray[900],
    marginBottom: 16,
    textAlign: "center",
  },
  driverRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 20,
  },
  driverAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary[100],
    alignItems: "center",
    justifyContent: "center",
  },
  driverAvatarText: { fontSize: 18, fontWeight: "700", color: colors.primary[700] },
  driverName: { fontSize: 16, fontWeight: "600", color: colors.gray[800] },
  driverPhone: { fontSize: 13, color: colors.gray[500], marginTop: 2 },
  proposalDetails: {
    flexDirection: "row",
    gap: 16,
    marginBottom: 16,
  },
  proposalDetail: {
    flex: 1,
    backgroundColor: colors.gray[50],
    borderRadius: 10,
    padding: 12,
    alignItems: "center",
  },
  proposalDetailLabel: { fontSize: 12, color: colors.gray[500], marginBottom: 4 },
  proposalDetailValue: { fontSize: 22, fontWeight: "800", color: colors.primary[700] },
  proposalRoute: {
    fontSize: 13,
    color: colors.gray[500],
    textAlign: "center",
  },
  rejectButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#fecaca",
    backgroundColor: "#fff1f2",
    marginTop: 10,
  },
  rejectButtonText: { color: colors.danger, fontWeight: "600", fontSize: 15 },
});
