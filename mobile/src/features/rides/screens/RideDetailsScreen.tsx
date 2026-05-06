import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { RouteProp, useRoute } from "@react-navigation/native";
import { CalendarDays, Clock3, MapPin, Users } from "lucide-react-native";
import { rideService } from "../services/ride.service";
import type { Ride } from "../types/ride.types";
import type { RootStackParamList } from "../../../navigation/RootNavigator";
import { colors } from "../../../shared/theme";

type RideDetailsRoute = RouteProp<RootStackParamList, "RideDetails">;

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
  const { rideId } = route.params;

  const [ride, setRide] = useState<Ride | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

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

          {ride.description ? (
            <View style={styles.descriptionBlock}>
              <Text style={styles.descriptionTitle}>Description</Text>
              <Text style={styles.descriptionText}>{ride.description}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Conducteur</Text>
          <Text style={styles.driverName}>{driverName}</Text>
          <Text style={styles.driverRating}>
            Note: {ride.driver?.rating ?? "5.0"}
          </Text>
        </View>
      </ScrollView>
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
  sectionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.gray[900],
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
});
