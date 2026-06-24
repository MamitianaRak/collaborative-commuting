import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NavigationProp } from "@react-navigation/native";
import { ArrowRight, MapPin, Sparkles, Star } from "lucide-react-native";
import { LocationPicker } from "../../rides/components/LocationPicker";
import { matchService } from "../services/match.service";
import type { MatchSuggestion } from "../types/match.types";
import type { RootStackParamList } from "../../../navigation/RootNavigator";
import { colors } from "../../../shared/theme";

const clampScore = (value: number) => Math.max(0, Math.min(100, Math.round(value)));

type SuggestionsNavigationProp = NavigationProp<RootStackParamList>;

export const SuggestionsScreen: React.FC = () => {
  const navigation = useNavigation<SuggestionsNavigationProp>();
  const [departureName, setDepartureName] = useState("");
  const [destinationName, setDestinationName] = useState("");
  const [departureCoords, setDepartureCoords] = useState<[number, number] | null>(null);
  const [destinationCoords, setDestinationCoords] = useState<[number, number] | null>(null);
  const [proximityThreshold, setProximityThreshold] = useState("20");
  const [maxResults, setMaxResults] = useState("10");
  const [suggestions, setSuggestions] = useState<MatchSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSearch = useMemo(
    () => Boolean(departureCoords && destinationCoords),
    [departureCoords, destinationCoords],
  );

  const handleSearch = async () => {
    if (!departureCoords || !destinationCoords) {
      setError("Sélectionnez un départ et une destination valides.");
      return;
    }

    const proximity = Number(proximityThreshold);
    const limit = Number(maxResults);

    if (Number.isNaN(proximity) || proximity <= 0 || Number.isNaN(limit) || limit <= 0) {
      setError("Les paramètres de recherche sont invalides.");
      return;
    }

    setLoading(true);
    setHasSearched(true);
    setError(null);

    const [departureLongitude, departureLatitude] = departureCoords;
    const [destinationLongitude, destinationLatitude] = destinationCoords;

    try {
      const data = await matchService.getSuggestions({
        departureLatitude,
        departureLongitude,
        destinationLatitude,
        destinationLongitude,
        proximityThreshold: proximity,
        maxResults: limit,
      });
      setSuggestions(data);
    } catch {
      setSuggestions([]);
      setError("Impossible de charger les suggestions.");
    } finally {
      setLoading(false);
    }
  };

  const emptyMessage = hasSearched
    ? "Aucune suggestion trouvée pour ces critères."
    : "Choisissez un départ et une destination pour afficher les suggestions.";

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <View style={styles.badge}>
            <Sparkles size={14} color={colors.primary[700]} />
            <Text style={styles.badgeText}>Smart suggestions</Text>
          </View>
          <Text style={styles.title}>Trouvez le trajet qui vous correspond</Text>
          <Text style={styles.subtitle}>
            Comparez la proximité, la fréquence et la note du conducteur.
          </Text>
        </View>

        <View style={styles.card}>
          <LocationPicker
            label="Départ"
            value={departureName}
            placeholder="Ex: Paris"
            onInputChange={setDepartureName}
            onLocationChange={(name, coords) => {
              setDepartureName(name);
              setDepartureCoords(coords);
            }}
          />

          <LocationPicker
            label="Destination"
            value={destinationName}
            placeholder="Ex: Lyon"
            onInputChange={setDestinationName}
            onLocationChange={(name, coords) => {
              setDestinationName(name);
              setDestinationCoords(coords);
            }}
          />

          <View style={styles.rowInputs}>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Rayon (km)</Text>
              <TextInput
                style={styles.inlineInputShell}
                value={proximityThreshold}
                onChangeText={(text) =>
                  setProximityThreshold(text.replace(/[^0-9]/g, ""))
                }
                keyboardType="number-pad"
                returnKeyType="done"
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Max résultats</Text>
              <TextInput
                style={styles.inlineInputShell}
                value={maxResults}
                onChangeText={(text) =>
                  setMaxResults(text.replace(/[^0-9]/g, ""))
                }
                keyboardType="number-pad"
                returnKeyType="done"
              />
            </View>
          </View>

          <Pressable
            style={[styles.primaryButton, (!canSearch || loading) && styles.primaryButtonDisabled]}
            onPress={handleSearch}
            disabled={!canSearch || loading}
          >
            {loading ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.primaryButtonText}>Obtenir les suggestions</Text>
            )}
          </Pressable>

          {!canSearch && (
            <Text style={styles.helperText}>
              Sélectionnez les deux lieux dans les suggestions pour lancer la recherche.
            </Text>
          )}

          {error && <Text style={styles.errorText}>{error}</Text>}
        </View>

        {loading ? (
          <View style={styles.centerState}>
            <ActivityIndicator color={colors.primary[600]} />
            <Text style={styles.centerStateText}>Recherche des suggestions...</Text>
          </View>
        ) : suggestions.length > 0 ? (
          <View style={styles.resultsList}>
            {suggestions.map((item) => (
              <SuggestionCard
                key={item.ride._id}
                suggestion={item}
                onPress={() => navigation.navigate("RideDetails", { rideId: item.ride._id })}
              />
            ))}
          </View>
        ) : (
          <View style={styles.centerState}>
            <MapPin size={28} color={colors.gray[400]} />
            <Text style={styles.centerStateText}>{emptyMessage}</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const SuggestionCard = ({
  suggestion,
  onPress,
}: {
  suggestion: MatchSuggestion;
  onPress: () => void;
}) => {
  const score = clampScore(suggestion.score);
  const proximityScore = clampScore(suggestion.proximityScore);
  const frequencyScore = clampScore(suggestion.frequencyScore);

  return (
    <Pressable style={styles.resultCard} onPress={onPress}>
      <View style={styles.resultHeader}>
        <View style={styles.routeColumn}>
          <View style={styles.routeRow}>
            <MapPin size={16} color={colors.primary[600]} />
            <Text style={styles.routeText}>{suggestion.ride.departure}</Text>
          </View>
          <View style={styles.routeRow}>
            <ArrowRight size={14} color={colors.gray[400]} />
            <Text style={styles.destinationText}>{suggestion.ride.destination}</Text>
          </View>
        </View>
        <View style={styles.priceBox}>
          <Text style={styles.priceText}>{suggestion.ride.price} €</Text>
          <Text style={styles.priceHint}>par personne</Text>
        </View>
      </View>

      <View style={styles.badgesRow}>
        <View style={styles.scoreBadge}>
          <Sparkles size={12} color={colors.primary[700]} />
          <Text style={styles.scoreBadgeText}>Score {score}</Text>
        </View>
        <View style={styles.scoreBadgeSecondary}>
          <Text style={styles.scoreBadgeText}>Proximité {proximityScore}</Text>
        </View>
        <View style={styles.scoreBadgeSecondary}>
          <Text style={styles.scoreBadgeText}>Fréquence {frequencyScore}</Text>
        </View>
      </View>

      <View style={styles.resultMetaRow}>
        <Text style={styles.metaText}>{suggestion.ride.time}</Text>
        <Text style={styles.metaText}>{suggestion.ride.availableSeats} places</Text>
        <View style={styles.ratingRow}>
          <Star size={12} color={colors.warning ?? "#f59e0b"} />
          <Text style={styles.metaText}>{suggestion.driverRating || suggestion.ride.driver?.rating || "-"}</Text>
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.gray[50],
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 28,
  },
  header: {
    paddingTop: 12,
    paddingBottom: 16,
    gap: 8,
  },
  badge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.primary[50],
  },
  badgeText: {
    color: colors.primary[700],
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  title: {
    fontSize: 26,
    fontWeight: "800",
    color: colors.gray[900],
    lineHeight: 32,
  },
  subtitle: {
    fontSize: 14,
    color: colors.gray[600],
    lineHeight: 20,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.gray[200],
    gap: 14,
  },
  rowInputs: {
    flexDirection: "row",
    gap: 12,
  },
  inputGroup: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.gray[700],
    marginBottom: 8,
  },
  inlineInputShell: {
    borderWidth: 1,
    borderColor: colors.gray[200],
    borderRadius: 12,
    backgroundColor: colors.gray[50],
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.gray[900],
    fontWeight: "700",
  },
  primaryButton: {
    backgroundColor: colors.primary[600],
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
  },
  primaryButtonDisabled: {
    opacity: 0.55,
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: "800",
  },
  helperText: {
    fontSize: 12,
    color: colors.gray[500],
    lineHeight: 18,
  },
  errorText: {
    fontSize: 13,
    color: colors.danger,
    fontWeight: "600",
  },
  centerState: {
    marginTop: 28,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 24,
  },
  centerStateText: {
    color: colors.gray[600],
    textAlign: "center",
    fontSize: 14,
    lineHeight: 20,
  },
  resultsList: {
    marginTop: 18,
    gap: 12,
  },
  resultCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.gray[200],
  },
  resultHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  routeColumn: {
    flex: 1,
    gap: 8,
  },
  routeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  routeText: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.gray[900],
    flexShrink: 1,
  },
  destinationText: {
    fontSize: 14,
    color: colors.gray[700],
    flexShrink: 1,
  },
  priceBox: {
    alignItems: "flex-end",
  },
  priceText: {
    fontSize: 18,
    fontWeight: "800",
    color: colors.primary[700],
  },
  priceHint: {
    fontSize: 11,
    color: colors.gray[500],
  },
  badgesRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 14,
  },
  scoreBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.primary[50],
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  scoreBadgeSecondary: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.gray[100],
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  scoreBadgeText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.gray[700],
  },
  resultMetaRow: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.gray[200],
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
    alignItems: "center",
  },
  metaText: {
    fontSize: 12,
    color: colors.gray[600],
    fontWeight: "600",
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
});
