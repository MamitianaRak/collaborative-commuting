import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { MapPin, Star, User, Zap } from "lucide-react-native";
import type { Ride } from "../types/ride.types";
import { colors } from "../../../shared/theme";

type RideCardProps = {
  ride: Ride;
  onPress: (ride: Ride) => void;
};

const formatRideDate = (date?: string): string => {
  if (!date) return "Date non renseignée";

  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) {
    return date;
  }

  return parsed.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export const RideCard: React.FC<RideCardProps> = ({ ride, onPress }) => {
  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => onPress(ride)}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={`Voir les détails du trajet ${ride.departure} vers ${ride.destination}`}
    >
      <View style={styles.topRow}>
        <View style={styles.routeColumn}>
          <View style={styles.locationRow}>
            <MapPin size={16} color={colors.primary[600]} />
            <Text style={styles.locationText}>{ride.departure}</Text>
            {ride.isImmediate ? (
              <View style={styles.immediateBadge}>
                <Zap size={12} color={colors.success} />
                <Text style={styles.immediateText}>En route</Text>
              </View>
            ) : null}
          </View>
          <View style={styles.locationRow}>
            <MapPin size={14} color={colors.gray[400]} />
            <Text style={styles.destinationText}>{ride.destination}</Text>
          </View>
        </View>

        <View style={styles.priceColumn}>
          <Text style={styles.priceValue}>{ride.price} EUR</Text>
          <Text style={styles.priceHint}>par personne</Text>
        </View>
      </View>

      <View style={styles.metaRow}>
        <Text style={styles.metaText}>{formatRideDate(ride.date)}</Text>
        <Text style={styles.metaText}>{ride.time}</Text>
        <Text style={styles.metaText}>{ride.availableSeats} places</Text>
      </View>

      <View style={styles.driverRow}>
        <View style={styles.driverIdentity}>
          <View style={styles.avatar}>
            <User size={16} color={colors.primary[700]} />
          </View>
          <View>
            <Text style={styles.driverName}>
              {ride.driver
                ? `${ride.driver.firstName} ${ride.driver.lastName}`
                : "Conducteur"}
            </Text>
            <View style={styles.ratingRow}>
              <Star size={12} color={colors.warning} />
              <Text style={styles.ratingText}>
                {ride.driver?.rating ?? "5.0"}
              </Text>
            </View>
          </View>
        </View>

        <Text style={styles.detailsLink}>Voir details</Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.gray[200],
    padding: 14,
    marginBottom: 12,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },
  routeColumn: {
    flex: 1,
    gap: 8,
  },
  priceColumn: {
    alignItems: "flex-end",
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  locationText: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.gray[900],
  },
  destinationText: {
    fontSize: 14,
    color: colors.gray[700],
    flexShrink: 1,
  },
  immediateBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: "#dcfce7",
  },
  immediateText: {
    fontSize: 11,
    color: "#15803d",
    fontWeight: "700",
  },
  priceValue: {
    fontSize: 18,
    fontWeight: "800",
    color: colors.primary[600],
  },
  priceHint: {
    fontSize: 11,
    color: colors.gray[500],
  },
  metaRow: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.gray[200],
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  metaText: {
    fontSize: 12,
    color: colors.gray[600],
  },
  driverRow: {
    marginTop: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  driverIdentity: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 999,
    backgroundColor: colors.primary[100],
    alignItems: "center",
    justifyContent: "center",
  },
  driverName: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.gray[900],
  },
  ratingRow: {
    marginTop: 2,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  ratingText: {
    fontSize: 12,
    color: colors.gray[600],
  },
  detailsLink: {
    color: colors.primary[700],
    fontWeight: "700",
    fontSize: 13,
  },
});
