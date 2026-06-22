import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Location from "expo-location";
import { MapPin, ArrowRight, Navigation } from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import type { NavigationProp } from "@react-navigation/native";
import { rideRequestService } from "../services/rideRequest.service";
import type { RideRequest } from "../types/ride-request.types";
import type { RootStackParamList } from "../../../navigation/RootNavigator";
import { colors } from "../../../shared/theme";

const POLL_INTERVAL_MS = 5000;

function getDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export const NearbyRequestsScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();

  const [requests, setRequests] = useState<RideRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [priceModal, setPriceModal] = useState<{ visible: boolean; req: RideRequest | null }>({ visible: false, req: null });
  const [priceInput, setPriceInput] = useState("");
  const [seatsInput, setSeatsInput] = useState("");

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchNearby = useCallback(async (lat: number, lng: number) => {
    try {
      const data = await rideRequestService.getNearby(lat, lng, 10);
      setRequests(data);
      setError(null);
    } catch {
      setError("Impossible de charger les demandes proches");
    }
  }, []);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setError("La géolocalisation est nécessaire pour voir les demandes proches.");
        setLoading(false);
        return;
      }
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const { latitude, longitude } = loc.coords;
      setCoords({ lat: latitude, lng: longitude });
      await fetchNearby(latitude, longitude);
      setLoading(false);

      pollRef.current = setInterval(() => fetchNearby(latitude, longitude), POLL_INTERVAL_MS);
    })();

    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [fetchNearby]);

  const openPriceModal = (req: RideRequest) => {
    setPriceInput("");
    setSeatsInput(String(req.seats));
    setPriceModal({ visible: true, req });
  };

  const handlePropose = async () => {
    const req = priceModal.req;
    if (!req) return;
    const price = parseFloat(priceInput);
    if (isNaN(price) || price < 0) {
      Alert.alert("Erreur", "Veuillez saisir un prix valide");
      return;
    }
    const seats = parseInt(seatsInput, 10);
    if (isNaN(seats) || seats < 1 || seats > 8) {
      Alert.alert("Erreur", "Veuillez saisir un nombre de places entre 1 et 8");
      return;
    }
    setPriceModal({ visible: false, req: null });
    setAcceptingId(req._id);
    try {
      await rideRequestService.propose(req._id, price, seats);
      setRequests((prev) => prev.filter((r) => r._id !== req._id));
      Alert.alert("Proposition envoyée", "Le passager va recevoir votre proposition et pourra l'accepter ou la refuser.");
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        "Impossible d'envoyer la proposition";
      Alert.alert("Erreur", Array.isArray(msg) ? msg[0] : msg);
    } finally {
      setAcceptingId(null);
    }
  };

  const renderItem = ({ item }: { item: RideRequest }) => {
    const passengerName =
      typeof item.passenger === "object"
        ? `${item.passenger.firstName} ${item.passenger.lastName}`
        : "Passager";

    const [pickupLng, pickupLat] = item.pickupLocation.coordinates;
    const distance =
      coords
        ? getDistanceKm(coords.lat, coords.lng, pickupLat, pickupLng).toFixed(1)
        : "—";

    const isAccepting = acceptingId === item._id;

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.passengerInfo}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {passengerName.charAt(0).toUpperCase()}
              </Text>
            </View>
            <Text style={styles.passengerName}>{passengerName}</Text>
          </View>
          <View style={styles.distanceBadge}>
            <Navigation size={12} color={colors.primary[600]} />
            <Text style={styles.distanceText}>{distance} km</Text>
          </View>
        </View>

        <View style={styles.routeRow}>
          <View style={styles.routePoint}>
            <MapPin size={14} color={colors.primary[600]} />
            <Text style={styles.routeText} numberOfLines={1}>{item.departure}</Text>
          </View>
          <ArrowRight size={14} color={colors.gray[400]} />
          <View style={styles.routePoint}>
            <MapPin size={14} color={colors.gray[400]} />
            <Text style={styles.routeText} numberOfLines={1}>{item.destination}</Text>
          </View>
        </View>

        {item.maxPrice != null && (
          <View style={styles.metaRow}>
            <Text style={styles.metaText}>Max {item.maxPrice} €</Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.acceptButton, isAccepting && styles.acceptButtonDisabled]}
          onPress={() => openPriceModal(item)}
          disabled={isAccepting}
          testID={`accept-button-${item._id}`}
        >
          {isAccepting ? (
            <ActivityIndicator color="white" size="small" />
          ) : (
            <Text style={styles.acceptButtonText}>Proposer</Text>
          )}
        </TouchableOpacity>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary[600]} />
          <Text style={styles.loadingText}>Localisation en cours…</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Demandes à proximité</Text>
        <Text style={styles.headerSub}>
          {requests.length > 0
            ? `${requests.length} demande${requests.length > 1 ? "s" : ""} trouvée${requests.length > 1 ? "s" : ""}`
            : "Actualisation toutes les 5s"}
        </Text>
      </View>

      {error ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : requests.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyText}>Aucune demande dans votre zone pour le moment.</Text>
        </View>
      ) : (
        <FlatList
          data={requests}
          keyExtractor={(item) => item._id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          testID="nearby-list"
        />
      )}

      <Modal
        visible={priceModal.visible}
        transparent
        animationType="slide"
        onRequestClose={() => setPriceModal({ visible: false, req: null })}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Proposer un prix</Text>
            <Text style={styles.modalSub}>
              {priceModal.req?.departure} → {priceModal.req?.destination}
            </Text>
            <TextInput
              style={styles.priceInput}
              value={priceInput}
              onChangeText={setPriceInput}
              placeholder="Ex: 15"
              keyboardType="numeric"
              placeholderTextColor={colors.gray[400]}
              autoFocus
            />
            <Text style={styles.priceCurrency}>€ (Euro)</Text>
            <Text style={styles.modalFieldLabel}>Nombre de places proposées</Text>
            <TextInput
              style={[styles.priceInput, styles.seatsInput]}
              value={seatsInput}
              onChangeText={setSeatsInput}
              placeholder="1"
              keyboardType="number-pad"
              placeholderTextColor={colors.gray[400]}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => setPriceModal({ visible: false, req: null })}
              >
                <Text style={styles.modalCancelText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirm}
                onPress={handlePropose}
              >
                <Text style={styles.modalConfirmText}>Confirmer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.gray[50] },
  header: {
    backgroundColor: colors.primary[600],
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
  },
  headerTitle: { fontSize: 20, fontWeight: "800", color: colors.white },
  headerSub: { fontSize: 13, color: "rgba(255,255,255,0.75)", marginTop: 2 },
  list: { padding: 16 },
  card: {
    backgroundColor: colors.white,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  passengerInfo: { flexDirection: "row", alignItems: "center", gap: 10 },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary[100],
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 15, fontWeight: "700", color: colors.primary[700] },
  passengerName: { fontSize: 15, fontWeight: "600", color: colors.gray[800] },
  distanceBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.primary[50],
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  distanceText: { fontSize: 12, fontWeight: "700", color: colors.primary[700] },
  routeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
  },
  routePoint: { flexDirection: "row", alignItems: "center", gap: 4, flex: 1 },
  routeText: { fontSize: 13, color: colors.gray[700], flex: 1 },
  metaRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 14,
  },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaText: { fontSize: 12, color: colors.gray[500] },
  acceptButton: {
    backgroundColor: colors.primary[600],
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: "center",
  },
  acceptButtonDisabled: { opacity: 0.6 },
  acceptButtonText: { color: "white", fontWeight: "700", fontSize: 14 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", padding: 20 },
  loadingText: { marginTop: 12, fontSize: 14, color: colors.gray[500] },
  errorText: { fontSize: 14, color: colors.danger, textAlign: "center" },
  emptyText: { fontSize: 14, color: colors.gray[500], textAlign: "center" },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: 40,
  },
  modalTitle: { fontSize: 18, fontWeight: "800", color: colors.gray[900], marginBottom: 4 },
  modalSub: { fontSize: 13, color: colors.gray[500], marginBottom: 20 },
  priceInput: {
    borderWidth: 1,
    borderColor: colors.gray[200],
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 22,
    fontWeight: "700",
    color: colors.gray[900],
    textAlign: "center",
  },
  priceCurrency: { textAlign: "center", color: colors.gray[400], fontSize: 13, marginTop: 6, marginBottom: 16 },
  modalFieldLabel: { fontSize: 13, fontWeight: "600", color: colors.gray[700], marginBottom: 8 },
  seatsInput: { fontSize: 16, marginBottom: 20 },
  modalActions: { flexDirection: "row", gap: 12 },
  modalCancel: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.gray[200],
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  modalCancelText: { color: colors.gray[600], fontWeight: "600" },
  modalConfirm: {
    flex: 1,
    backgroundColor: colors.primary[600],
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  modalConfirmText: { color: colors.white, fontWeight: "700" },
});
