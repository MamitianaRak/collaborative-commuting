import React, { useCallback, useEffect, useState } from "react";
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
import { useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import {
  ArrowRight,
  Calendar,
  Clock,
  CreditCard,
  MapPin,
  Star,
  Users,
} from "lucide-react-native";
import { usePaymentSheet } from "@stripe/stripe-react-native";
import { rideService } from "../services/ride.service";
import { paymentService } from "../services/payment.service";
import { reportService } from "../../users/services/report.service";
import type { PopulatedBooking } from "../types/ride.types";
import type { RootStackParamList } from "../../../navigation/RootNavigator";
import { useAuth } from "../../auth/context/AuthContext";
import { colors } from "../../../shared/theme";

const formatDate = (dateStr: string) =>
  new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(dateStr));

type ReservationDetailsRouteProp = RouteProp<RootStackParamList, "ReservationDetails">;

const statusConfig: Record<string, { label: string; color: string; bg: string }> = {
  confirmed: {
    label: "Confirmée",
    color: colors.success ?? "#16a34a",
    bg: (colors.success ?? "#16a34a") + "15",
  },
  pending: {
    label: "En attente",
    color: colors.warning ?? "#d97706",
    bg: (colors.warning ?? "#d97706") + "15",
  },
  cancelled: {
    label: "Annulée",
    color: colors.danger ?? "#dc2626",
    bg: (colors.danger ?? "#dc2626") + "15",
  },
};

const paymentConfig: Record<string, { label: string; color: string; bg: string }> = {
  paid: {
    label: "Payé",
    color: colors.success ?? "#16a34a",
    bg: (colors.success ?? "#16a34a") + "15",
  },
  unpaid: {
    label: "Non payé",
    color: colors.warning ?? "#d97706",
    bg: (colors.warning ?? "#d97706") + "15",
  },
  failed: {
    label: "Paiement échoué",
    color: colors.danger ?? "#dc2626",
    bg: (colors.danger ?? "#dc2626") + "15",
  },
};

export const ReservationDetailsScreen: React.FC = () => {
  const { user } = useAuth();
  const route = useRoute<ReservationDetailsRouteProp>();
  const { bookingId } = route.params;
  const { initPaymentSheet, presentPaymentSheet } = usePaymentSheet();

  const [booking, setBooking] = useState<PopulatedBooking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [isBlocking, setIsBlocking] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);

  const loadBooking = useCallback(async () => {
    if (!user?._id) return;
    try {
      const response = await rideService.getUserBookings(user._id);
      const found = response.asPassenger.find((b) => b._id === bookingId);
      if (found) {
        setBooking(found);
      } else {
        setError("Réservation introuvable.");
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur inconnue";
      setError(`Impossible de charger la réservation. ${message}`);
    } finally {
      setLoading(false);
    }
  }, [user?._id, bookingId]);

  const handleBlock = useCallback(async () => {
    if (!booking?.ride?.driver?._id) return;
    setIsBlocking(true);
    try {
      await reportService.blockUser(booking.ride.driver._id);
      setIsBlocked(true);
      Alert.alert("Succès", "Conducteur bloqué avec succès");
    } catch {
      Alert.alert("Erreur", "Impossible de bloquer ce conducteur");
    } finally {
      setIsBlocking(false);
    }
  }, [booking]);

  const handlePay = useCallback(async () => {
    if (!booking) return;
    setPaying(true);
    try {
      const { clientSecret } = await paymentService.createPaymentIntent(booking._id);
      const { error } = await initPaymentSheet({
        paymentIntentClientSecret: clientSecret,
        merchantDisplayName: "CovoitHub",
      });
      if (error) {
        setError(`Erreur d'initialisation: ${error.message}`);
        setPaying(false);
        return;
      }
      const result = await presentPaymentSheet();
      if (result.error) {
        setError(`Paiement échoué: ${result.error.message}`);
      } else {
        setError(null);
        // Reload booking to get updated payment status
        await loadBooking();
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur inconnue";
      setError(`Erreur de paiement: ${message}`);
    } finally {
      setPaying(false);
    }
  }, [booking, initPaymentSheet, presentPaymentSheet, loadBooking]);

  useEffect(() => {
    loadBooking();
  }, [loadBooking]);

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator color={colors.primary[600]} />
        </View>
      </SafeAreaView>
    );
  }

  if (error || !booking) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <Text style={styles.errorText}>{error ?? "Réservation introuvable."}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const status = statusConfig[booking.status] ?? statusConfig.confirmed;
  const date = booking.ride?.date ? formatDate(booking.ride.date) : "—";
  const time = booking.ride?.time ?? "—";
  const driver = booking.ride?.driver;
  const total = booking.ride.price * booking.seats;
  const rideIsPast = booking.ride?.date && new Date(booking.ride.date) < new Date();
  const canBlock = booking.status === "confirmed" && rideIsPast && !!driver;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.statusBanners}>
          <View style={[styles.statusBanner, { backgroundColor: status.bg }]}>
            <Text style={[styles.statusLabel, { color: status.color }]}>
              {status.label}
            </Text>
          </View>
          <View style={[styles.statusBanner, { backgroundColor: paymentConfig[booking.paymentStatus ?? "unpaid"].bg }]}>
            <Text style={[styles.statusLabel, { color: paymentConfig[booking.paymentStatus ?? "unpaid"].color }]}>
              {paymentConfig[booking.paymentStatus ?? "unpaid"].label}
            </Text>
          </View>
        </View>

        {booking.paymentStatus !== "paid" && booking.status !== "cancelled" && (
          <TouchableOpacity
            onPress={handlePay}
            disabled={paying}
            style={[styles.payButton, paying && styles.payButtonDisabled]}
          >
            <CreditCard size={18} color="white" />
            <Text style={styles.payButtonText}>
              {paying ? "Traitement..." : "Payer maintenant"}
            </Text>
          </TouchableOpacity>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Trajet</Text>
          <View style={styles.routeRow}>
            <View style={styles.routePoint}>
              <MapPin size={18} color={colors.primary[600]} />
              <Text style={styles.routeCity}>{booking.ride.departure}</Text>
            </View>
            <ArrowRight size={18} color={colors.gray[400]} />
            <View style={styles.routePoint}>
              <MapPin size={18} color={colors.danger ?? "#dc2626"} />
              <Text style={styles.routeCity}>{booking.ride.destination}</Text>
            </View>
          </View>
          <View style={styles.metaRow}>
            <Calendar size={14} color={colors.gray[400]} />
            <Text style={styles.metaText}>{date}</Text>
          </View>
          <View style={styles.metaRow}>
            <Clock size={14} color={colors.gray[400]} />
            <Text style={styles.metaText}>{time}</Text>
          </View>
        </View>

        {driver && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Conducteur</Text>
            <View style={styles.driverRow}>
              <View style={styles.driverAvatar}>
                <Text style={styles.driverInitials}>
                  {driver.firstName[0]}
                  {driver.lastName[0]}
                </Text>
              </View>
              <View>
                <Text style={styles.driverName}>
                  {driver.firstName} {driver.lastName}
                </Text>
                <View style={styles.ratingRow}>
                  <Star
                    size={12}
                    color={colors.warning ?? "#d97706"}
                    fill={colors.warning ?? "#d97706"}
                  />
                  <Text style={styles.ratingText}>
                    {driver.rating?.toFixed(1) ?? "—"} ({driver.ratingCount ?? 0} avis)
                  </Text>
                </View>
              </View>
            </View>
            {canBlock && (
              <TouchableOpacity
                onPress={handleBlock}
                disabled={isBlocking || isBlocked}
                style={styles.blockButton}
              >
                <Text style={styles.blockButtonText}>
                  {isBlocked ? "Conducteur bloqué" : isBlocking ? "Blocage..." : "Bloquer le conducteur"}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Détails de la réservation</Text>
          <View style={styles.detailRow}>
            <View style={styles.detailLeft}>
              <Users size={15} color={colors.gray[400]} />
              <Text style={styles.detailLabel}>Places réservées</Text>
            </View>
            <Text style={styles.detailValue}>
              {booking.seats} place{booking.seats > 1 ? "s" : ""}
            </Text>
          </View>
          <View style={styles.detailRow}>
            <View style={styles.detailLeft}>
              <Text style={styles.detailLabel}>Prix par place</Text>
            </View>
            <Text style={styles.detailValue}>{booking.ride.price} €</Text>
          </View>
          <View style={[styles.detailRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>Total payé</Text>
            <Text style={styles.totalValue}>{total} €</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.gray[50] },
  scrollContent: { padding: 16, paddingBottom: 32 },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  errorText: { color: colors.gray[500], fontSize: 14 },
  statusBanners: { flexDirection: "row", gap: 8, marginBottom: 16 },
  statusBanner: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: "center",
    marginBottom: 0,
  },
  statusLabel: { fontSize: 15, fontWeight: "700" },
  section: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.gray[500],
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  routeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  routePoint: { flexDirection: "row", alignItems: "center", gap: 6, flex: 1 },
  routeCity: { fontSize: 15, fontWeight: "700", color: colors.gray[900], flexShrink: 1 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 },
  metaText: { fontSize: 13, color: colors.gray[500] },
  driverRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  driverAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary[100] ?? "#dbeafe",
    justifyContent: "center",
    alignItems: "center",
  },
  driverInitials: { fontSize: 16, fontWeight: "700", color: colors.primary[600] },
  driverName: { fontSize: 15, fontWeight: "600", color: colors.gray[800] },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  ratingText: { fontSize: 12, color: colors.gray[500] },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[100],
  },
  detailLeft: { flexDirection: "row", alignItems: "center", gap: 6 },
  detailLabel: { fontSize: 14, color: colors.gray[600] },
  detailValue: { fontSize: 14, fontWeight: "600", color: colors.gray[800] },
  totalRow: { borderBottomWidth: 0, marginTop: 4 },
  totalLabel: { fontSize: 15, fontWeight: "700", color: colors.gray[900] },
  totalValue: { fontSize: 18, fontWeight: "800", color: colors.primary[600] },
  payButton: {
    backgroundColor: colors.primary[600],
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginTop: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  payButtonDisabled: {
    opacity: 0.6,
  },
  payButtonText: {
    color: "white",
    fontSize: 15,
    fontWeight: "700",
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
  blockButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.danger,
  },
});
