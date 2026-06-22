import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigation } from "@react-navigation/native";
import type { NavigationProp } from "@react-navigation/native";
import { Search } from "lucide-react-native";
import { rideService } from "../services/ride.service";
import { RideCard } from "../components/RideCard";
import { LocationPicker } from "../components/LocationPicker";
import {
  type SearchRideParams,
  searchRideSchema,
} from "../zod-schemas/ride.schemas";
import type { Ride } from "../types/ride.types";
import type { RootStackParamList } from "../../../navigation/RootNavigator";
import { colors } from "../../../shared/theme";

const getTodayDate = () => new Date().toISOString().split("T")[0] ?? "";

type SearchNavigationProp = NavigationProp<RootStackParamList>;

export const SearchRidesScreen: React.FC = () => {
  const navigation = useNavigation<SearchNavigationProp>();
  const [rides, setRides] = useState<Ride[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<SearchRideParams>({
    resolver: zodResolver(searchRideSchema),
    defaultValues: {
      departure: "",
      destination: "",
      date: getTodayDate(),
    },
  });

  const onSubmit = async (values: SearchRideParams) => {
    setIsLoading(true);
    setApiError(null);
    setHasSearched(true);

    try {
      const response = await rideService.searchRides(values);
      setRides(response);
    } catch (error) {
      const errorMsg =
        error instanceof Error ? error.message : "Erreur inconnue";
      setApiError(`Impossible de charger les trajets. ${errorMsg}`);
      setRides([]);
    } finally {
      setIsLoading(false);
    }
  };

  const emptyMessage = useMemo(() => {
    if (!hasSearched) {
      return "Saisis ton départ, ta destination et la date pour rechercher des trajets.";
    }

    if (isLoading) {
      return "Recherche en cours...";
    }

    return "Aucun trajet trouvé pour ces critères.";
  }, [hasSearched, isLoading]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Rechercher un trajet</Text>
          <Text style={styles.subtitle}>
            Trouvez rapidement un covoiturage disponible.
          </Text>
        </View>

        <View style={styles.formCard}>
          <Controller
            control={control}
            name="departure"
            render={({ field: { onChange, value } }) => (
              <LocationPicker
                label="Départ"
                value={value}
                onInputChange={onChange}
                onLocationChange={(name) => onChange(name)}
                placeholder="Ex: Paris"
                error={errors.departure?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="destination"
            render={({ field: { onChange, value } }) => (
              <LocationPicker
                label="Destination"
                value={value}
                onInputChange={onChange}
                onLocationChange={(name) => onChange(name)}
                placeholder="Ex: Lyon"
                error={errors.destination?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="date"
            render={({ field: { onChange, onBlur, value } }) => (
              <View style={styles.fieldContainer}>
                <Text style={styles.label}>Date</Text>
                <TextInput
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  placeholder="AAAA-MM-JJ"
                  placeholderTextColor={colors.gray[400]}
                  style={[styles.input, errors.date ? styles.inputError : null]}
                />
                {errors.date ? (
                  <Text style={styles.errorText}>{errors.date.message}</Text>
                ) : null}
              </View>
            )}
          />

          <TouchableOpacity
            style={styles.searchButton}
            onPress={handleSubmit(onSubmit)}
            disabled={isLoading}
            accessibilityRole="button"
            accessibilityLabel="Rechercher des trajets"
          >
            {isLoading ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <>
                <Search size={16} color={colors.white} />
                <Text style={styles.searchButtonText}>Rechercher</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.suggestionsButton}
            onPress={() => navigation.navigate("Suggestions")}
            accessibilityRole="button"
            accessibilityLabel="Voir les suggestions"
          >
            <Text style={styles.suggestionsButtonText}>
              Voir les suggestions
            </Text>
          </TouchableOpacity>

          {apiError ? <Text style={styles.apiError}>{apiError}</Text> : null}
        </View>

        <FlatList
          data={rides}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <RideCard
              ride={item}
              onPress={(ride) =>
                navigation.navigate("RideDetails", { rideId: ride._id })
              }
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>{emptyMessage}</Text>
            </View>
          }
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.gray[50],
  },
  container: {
    flex: 1,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  header: {
    paddingTop: 10,
    paddingBottom: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    color: colors.gray[900],
  },
  subtitle: {
    marginTop: 4,
    fontSize: 14,
    color: colors.gray[600],
  },
  formCard: {
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.gray[200],
    padding: 14,
    gap: 12,
  },
  fieldContainer: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.gray[800],
  },
  input: {
    borderWidth: 1,
    borderColor: colors.gray[300],
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
    color: colors.gray[900],
    backgroundColor: colors.white,
  },
  inputError: {
    borderColor: colors.danger,
  },
  errorText: {
    color: colors.danger,
    fontSize: 12,
  },
  searchButton: {
    marginTop: 4,
    backgroundColor: colors.primary[600],
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  searchButtonText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: "700",
  },
  suggestionsButton: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: colors.gray[100],
    borderWidth: 1,
    borderColor: colors.gray[200],
    marginTop: 10,
  },
  suggestionsButtonText: {
    color: colors.gray[800],
    fontSize: 15,
    fontWeight: "700",
  },
  apiError: {
    color: colors.danger,
    fontSize: 13,
  },
  listContent: {
    paddingTop: 14,
    paddingBottom: 28,
  },
  emptyContainer: {
    borderWidth: 1,
    borderColor: colors.gray[200],
    borderRadius: 12,
    backgroundColor: colors.white,
    padding: 16,
    marginTop: 6,
  },
  emptyText: {
    fontSize: 14,
    color: colors.gray[600],
    textAlign: "center",
  },
});
