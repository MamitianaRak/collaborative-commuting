import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NavigationProp } from "@react-navigation/native";
import { ArrowRight, Calendar, MapPin, Users } from "lucide-react-native";
import { rideService } from "../services/ride.service";
import type { PopulatedBooking } from "../types/ride.types";
import type { RootStackParamList } from "../../../navigation/RootNavigator";
import { useAuth } from "../../auth/context/AuthContext";
import { colors } from "../../../shared/theme";

const formatDate = (dateStr: string) =>
  new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(dateStr));

const statusLabel: Record<string, { label: string; color: string }> = {
  confirmed: { label: "Confirmée", color: colors.success ?? "#16a34a" },
  pending: { label: "En attente", color: colors.warning ?? "#d97706" },
  cancelled: { label: "Annulée", color: colors.danger ?? "#dc2626" },
};

type MyReservationsNavigationProp = NavigationProp<RootStackParamList>;

export const MyReservationsScreen: React.FC = () => {
  const { user } = useAuth();
  const navigation = useNavigation<MyReservationsNavigationProp>();
  const [bookings, setBookings] = useState<PopulatedBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    if (!user?._id) {
      setBookings([]);
      setError("Utilisateur non connecté.");
      setLoading(false);
      return;
    }
    try {
      const response = await rideService.getUserBookings(user._id);
      setBookings(response.asPassenger ?? []);
      setError(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur inconnue";
      setError(`Impossible de charger vos réservations. ${message}`);
    } finally {
      setLoading(false);
    }
  }, [user?._id]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadBookings();
    setRefreshing(false);
  }, [loadBookings]);

  const renderItem = ({ item }: { item: PopulatedBooking }) => {
    const status = statusLabel[item.status] ?? statusLabel.confirmed;
    const date = item.ride?.date ? formatDate(item.ride.date) : "—";
    const driverName = item.ride?.driver
      ? `${item.ride.driver.firstName} ${item.ride.driver.lastName}`
      : "Conducteur inconnu";

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() =>
          navigation.navigate("ReservationDetails", { bookingId: item._id })
        }
        activeOpacity={0.7}
      >
        <View style={styles.cardHeader}>
          <View style={styles.route}>
            <MapPin size={14} color={colors.primary[600]} />
            <Text style={styles.routeText} numberOfLines={1}>
              {item.ride.departure}
            </Text>
            <ArrowRight size={14} color={colors.gray[400]} />
            <Text style={styles.routeText} numberOfLines={1}>
              {item.ride.destination}
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: status.color + "20" }]}>
            <Text style={[styles.statusText, { color: status.color }]}>
              {status.label}
            </Text>
          </View>
        </View>

        <View style={styles.cardBody}>
          <View style={styles.metaRow}>
            <Calendar size={13} color={colors.gray[400]} />
            <Text style={styles.metaText}>{date}</Text>
          </View>
          <View style={styles.metaRow}>
            <Users size={13} color={colors.gray[400]} />
            <Text style={styles.metaText}>
              {item.seats} place{item.seats > 1 ? "s" : ""}
            </Text>
          </View>
        </View>

        <View style={styles.cardFooter}>
          <Text style={styles.driverText}>Par {driverName}</Text>
          <Text style={styles.priceText}>{item.ride.price * item.seats} €</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Mes réservations</Text>
          <Text style={styles.subtitle}>
            Retrouvez tous les trajets que vous avez réservés.
          </Text>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator color={colors.primary[600]} />
            <Text style={styles.loadingText}>Chargement des réservations...</Text>
          </View>
        ) : error ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>{error}</Text>
          </View>
        ) : (
          <FlatList
            data={bookings}
            keyExtractor={(item) => item._id}
            renderItem={renderItem}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor={colors.primary[600]}
              />
            }
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>
                  Aucune réservation pour le moment.
                </Text>
              </View>
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.gray[50] },
  container: { flex: 1, paddingHorizontal: 16 },
  header: { paddingTop: 12, paddingBottom: 8 },
  title: { fontSize: 24, fontWeight: "800", color: colors.gray[900] },
  subtitle: { marginTop: 4, fontSize: 14, color: colors.gray[600] },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  loadingText: { color: colors.gray[600], fontSize: 14 },
  listContent: { paddingVertical: 12, paddingBottom: 24 },
  emptyContainer: { paddingVertical: 32, alignItems: "center" },
  emptyText: { color: colors.gray[500], fontSize: 14, textAlign: "center" },
  card: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  route: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    flex: 1,
    marginRight: 8,
  },
  routeText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.gray[800],
    flexShrink: 1,
  },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  statusText: { fontSize: 11, fontWeight: "600" },
  cardBody: { flexDirection: "row", gap: 16, marginBottom: 10 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaText: { fontSize: 13, color: colors.gray[500] },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: colors.gray[100],
    paddingTop: 10,
  },
  driverText: { fontSize: 13, color: colors.gray[500] },
  priceText: { fontSize: 16, fontWeight: "700", color: colors.primary[600] },
});
