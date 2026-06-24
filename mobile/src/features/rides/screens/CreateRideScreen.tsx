import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Pressable,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as Location from "expo-location";
import { z } from "zod";
import { colors } from "../../../shared/theme";
import type { MainTabParamList } from "../../../navigation/RootNavigator";
import { LocationMapModal } from "../components/LocationMapModal";
import { LocationPicker } from "../components/LocationPicker";
import { rideService } from "../services/ride.service";
import { createRideSchema } from "../zod-schemas/ride.schemas";

const rideFormSchema = z.object({
  departure: z.string().trim().min(2, "Le lieu de départ est requis"),
  destination: z.string().trim().min(2, "La destination est requise"),
  date: z.string().trim().min(1, "La date est requise"),
  time: z.string().trim().min(1, "L'heure est requise"),
  availableSeats: z
    .number()
    .int("Le nombre de places doit être un entier")
    .min(1, "Minimum 1 place")
    .max(8, "Maximum 8 places"),
  price: z
    .number()
    .min(0, "Le prix ne peut pas être négatif")
    .max(1000, "Le prix ne peut pas dépasser 1000€"),
  description: z
    .string()
    .trim()
    .max(500, "La description ne doit pas dépasser 500 caractères")
    .optional(),
  isImmediate: z.boolean(),
  departureCoordinates: z.tuple([z.number(), z.number()]).optional(),
  destinationCoordinates: z.tuple([z.number(), z.number()]).optional(),
});

type RideFormValues = z.infer<typeof rideFormSchema>;
type CreateRideNavigationProp = BottomTabNavigationProp<
  MainTabParamList,
  "CreateRide"
>;

const getTodayDate = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getCurrentTime = () => {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
};

const formatAddress = (address: Location.LocationGeocodedAddress) => {
  return (
    [address.name, address.street, address.city].filter(Boolean).join(", ") ||
    "Ma position actuelle"
  );
};

const resolveCoordinates = async (
  place: string
): Promise<[number, number] | null> => {
  const results = await Location.geocodeAsync(place);
  const first = results[0];

  if (
    !first ||
    typeof first.latitude !== "number" ||
    typeof first.longitude !== "number"
  ) {
    return null;
  }

  return [first.longitude, first.latitude];
};

export const CreateRideScreen: React.FC = () => {
  const navigation = useNavigation<CreateRideNavigationProp>();
  const [isLocating, setIsLocating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [mapPreview, setMapPreview] = useState<{
    label: string;
  } | null>(null);

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
    reset,
    watch,
  } = useForm<RideFormValues>({
    resolver: zodResolver(rideFormSchema),
    defaultValues: {
      departure: "",
      destination: "",
      date: getTodayDate(),
      time: getCurrentTime(),
      availableSeats: 1,
      price: 0,
      description: "",
      isImmediate: false,
      departureCoordinates: undefined,
      destinationCoordinates: undefined,
    },
  });

  const isImmediate = watch("isImmediate");
  const departureCoordinates = watch("departureCoordinates");
  const destinationCoordinates = watch("destinationCoordinates");

  const openMapPreview = (label: string) => {
    setMapPreview({ label });
  };

  const fillCurrentLocation = async () => {
    try {
      setIsLocating(true);
      const permission = await Location.requestForegroundPermissionsAsync();

      if (permission.status !== "granted") {
        Alert.alert(
          "Permission GPS",
          "Autorisez l'accès à la localisation pour utiliser Maintenant."
        );
        return;
      }

      const currentPosition = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const [reverseGeocoded] = await Location.reverseGeocodeAsync({
        latitude: currentPosition.coords.latitude,
        longitude: currentPosition.coords.longitude,
      });

      setValue(
        "departure",
        reverseGeocoded
          ? formatAddress(reverseGeocoded)
          : "Ma position actuelle",
        {
          shouldValidate: true,
          shouldDirty: true,
        }
      );
      setValue(
        "departureCoordinates",
        [currentPosition.coords.longitude, currentPosition.coords.latitude],
        {
          shouldValidate: true,
          shouldDirty: true,
        }
      );
      setValue("isImmediate", true, {
        shouldValidate: true,
        shouldDirty: true,
      });
      setValue("date", getTodayDate(), {
        shouldValidate: true,
        shouldDirty: true,
      });
      setValue("time", getCurrentTime(), {
        shouldValidate: true,
        shouldDirty: true,
      });
    } catch {
      Alert.alert("GPS", "Impossible de récupérer votre position actuelle.");
      setValue("isImmediate", false, {
        shouldValidate: true,
        shouldDirty: true,
      });
    } finally {
      setIsLocating(false);
    }
  };

  const handleImmediateChange = async (value: boolean) => {
    setValue("isImmediate", value, { shouldValidate: true, shouldDirty: true });

    if (value) {
      await fillCurrentLocation();
    }
  };

  const onSubmit = async (values: RideFormValues) => {
    try {
      setIsSaving(true);

      let departureCoordinates = values.departureCoordinates;
      if (!departureCoordinates) {
        const resolvedDepartureCoordinates = await resolveCoordinates(
          values.departure
        );
        departureCoordinates = resolvedDepartureCoordinates ?? undefined;
      }

      if (!departureCoordinates) {
        Alert.alert("Départ", "Impossible de localiser le lieu de départ.");
        return;
      }

      const destinationCoordinates =
        values.destinationCoordinates ??
        (await resolveCoordinates(values.destination)) ??
        undefined;
      if (!destinationCoordinates) {
        Alert.alert("Destination", "Impossible de localiser la destination.");
        return;
      }

      const payloadResult = createRideSchema.safeParse({
        ...values,
        departureCoordinates,
        destinationCoordinates,
      });

      if (!payloadResult.success) {
        Alert.alert(
          "Formulaire invalide",
          payloadResult.error.issues[0]?.message ||
            "Vérifiez les champs du trajet."
        );
        return;
      }

      await rideService.createRide(payloadResult.data);

      Alert.alert("Trajet publié", "Votre trajet a bien été créé.");
      reset({
        departure: "",
        destination: "",
        date: getTodayDate(),
        time: getCurrentTime(),
        availableSeats: 1,
        price: 0,
        description: "",
        isImmediate: false,
        departureCoordinates: undefined,
        destinationCoordinates: undefined,
      });
      navigation.navigate("Home");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Impossible de créer le trajet.";
      Alert.alert("Erreur", message);
    } finally {
      setIsSaving(false);
    }
  };

  const isBusy = isLocating || isSaving;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.title}>Proposer un trajet</Text>
          <Text style={styles.subtitle}>
            Publiez un trajet rapidement avec votre position GPS si nécessaire.
          </Text>
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Départ immédiat</Text>
            <Switch
              value={isImmediate}
              onValueChange={handleImmediateChange}
              trackColor={{
                false: colors.gray[300],
                true: colors.primary[300],
              }}
              thumbColor={isImmediate ? colors.primary[600] : colors.gray[100]}
              disabled={isBusy}
            />
          </View>
          <Text style={styles.sectionDescription}>
            Activez ce mode pour récupérer votre position actuelle avec le GPS.
          </Text>
          {isLocating && (
            <View style={styles.inlineLoading}>
              <ActivityIndicator color={colors.primary[600]} />
              <Text style={styles.inlineLoadingText}>
                Récupération de la position...
              </Text>
            </View>
          )}
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeaderWithAction}>
            <Text style={styles.sectionTitle}>Trajet</Text>
            <Pressable
              style={[
                styles.sectionActionButton,
                !(departureCoordinates || destinationCoordinates) &&
                  styles.sectionActionButtonDisabled,
              ]}
              onPress={() => {
                if (mapPreview) {
                  return;
                }

                if (departureCoordinates) {
                  openMapPreview("Carte du trajet");
                  return;
                }

                if (destinationCoordinates) {
                  openMapPreview("Carte du trajet");
                }
              }}
              disabled={!(departureCoordinates || destinationCoordinates)}
            >
              <Text style={styles.sectionActionText}>Carte</Text>
            </Pressable>
          </View>

          <Controller
            control={control}
            name="departure"
            render={({ field: { onChange, value } }) => (
              <LocationPicker
                label="Départ"
                value={value}
                placeholder="Ex: Gare de Lyon, Paris"
                onInputChange={(nextValue) => {
                  onChange(nextValue);
                  setValue("departureCoordinates", undefined, {
                    shouldValidate: true,
                    shouldDirty: true,
                  });
                }}
                onLocationChange={(name, coordinates) => {
                  onChange(name);
                  setValue("departureCoordinates", coordinates, {
                    shouldValidate: true,
                    shouldDirty: true,
                  });
                }}
                error={
                  errors.departure?.message ||
                  errors.departureCoordinates?.message
                }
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
                placeholder="Ex: Marseille"
                onInputChange={(nextValue) => {
                  onChange(nextValue);
                  setValue("destinationCoordinates", undefined, {
                    shouldValidate: true,
                    shouldDirty: true,
                  });
                }}
                onLocationChange={(name, coordinates) => {
                  onChange(name);
                  setValue("destinationCoordinates", coordinates, {
                    shouldValidate: true,
                    shouldDirty: true,
                  });
                }}
                error={
                  errors.destination?.message ||
                  errors.destinationCoordinates?.message
                }
              />
            )}
          />

          <View style={styles.row}>
            <View style={styles.halfColumn}>
              <Text style={styles.label}>Date</Text>
              <Controller
                control={control}
                name="date"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    style={[styles.input, errors.date && styles.inputError]}
                    placeholder="AAAA-MM-JJ"
                    placeholderTextColor={colors.gray[400]}
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    editable={!isBusy && !isImmediate}
                  />
                )}
              />
              {errors.date && (
                <Text style={styles.errorText}>{errors.date.message}</Text>
              )}
            </View>

            <View style={styles.halfColumn}>
              <Text style={styles.label}>Heure</Text>
              <Controller
                control={control}
                name="time"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    style={[styles.input, errors.time && styles.inputError]}
                    placeholder="HH:MM"
                    placeholderTextColor={colors.gray[400]}
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    editable={!isBusy && !isImmediate}
                  />
                )}
              />
              {errors.time && (
                <Text style={styles.errorText}>{errors.time.message}</Text>
              )}
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Détails</Text>

          <View style={styles.row}>
            <View style={styles.halfColumn}>
              <Text style={styles.label}>Places</Text>
              <Controller
                control={control}
                name="availableSeats"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    style={[
                      styles.input,
                      errors.availableSeats && styles.inputError,
                    ]}
                    placeholder="1"
                    placeholderTextColor={colors.gray[400]}
                    value={isNaN(value) ? "" : String(value)}
                    onChangeText={(text) => {
                      const digits = text.replace(/[^0-9]/g, "");
                      onChange(digits === "" ? 0 : parseInt(digits, 10));
                    }}
                    onBlur={onBlur}
                    keyboardType="number-pad"
                    editable={!isBusy}
                  />
                )}
              />
              {errors.availableSeats && (
                <Text style={styles.errorText}>
                  {errors.availableSeats.message}
                </Text>
              )}
            </View>

            <View style={styles.halfColumn}>
              <Text style={styles.label}>Prix (€)</Text>
              <Controller
                control={control}
                name="price"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    style={[styles.input, errors.price && styles.inputError]}
                    placeholder="0"
                    placeholderTextColor={colors.gray[400]}
                    value={isNaN(value) ? "" : String(value)}
                    onChangeText={(text) => {
                      const cleaned = text
                        .replace(/[^0-9.]/g, "")
                        .replace(/(\..*?)\..*/g, "$1");
                      onChange(
                        cleaned === "" || cleaned === "."
                          ? 0
                          : parseFloat(cleaned)
                      );
                    }}
                    onBlur={onBlur}
                    keyboardType="decimal-pad"
                    editable={!isBusy}
                  />
                )}
              />
              {errors.price && (
                <Text style={styles.errorText}>{errors.price.message}</Text>
              )}
            </View>
          </View>

          <Text style={styles.label}>Description</Text>
          <Controller
            control={control}
            name="description"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                style={[
                  styles.input,
                  styles.textArea,
                  errors.description && styles.inputError,
                ]}
                placeholder="Détails du trajet, bagages, ambiance, etc."
                placeholderTextColor={colors.gray[400]}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                multiline
                numberOfLines={4}
                editable={!isBusy}
              />
            )}
          />
          {errors.description && (
            <Text style={styles.errorText}>{errors.description.message}</Text>
          )}
        </View>

        <TouchableOpacity
          style={[styles.button, isBusy && styles.buttonDisabled]}
          onPress={handleSubmit(onSubmit)}
          disabled={isBusy}
        >
          {isSaving ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.buttonText}>Publier le trajet</Text>
          )}
        </TouchableOpacity>
      </ScrollView>

      <LocationMapModal
        visible={!!mapPreview}
        title={mapPreview?.label ?? "Carte du trajet"}
        departureCoordinates={
          departureCoordinates
            ? {
                latitude: departureCoordinates[1],
                longitude: departureCoordinates[0],
              }
            : null
        }
        destinationCoordinates={
          destinationCoordinates
            ? {
                latitude: destinationCoordinates[1],
                longitude: destinationCoordinates[0],
              }
            : null
        }
        onClose={() => setMapPreview(null)}
      />
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.gray[100],
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 24,
  },
  header: {
    backgroundColor: colors.primary[600],
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 28,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: colors.white,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: "rgba(255,255,255,0.85)",
  },
  card: {
    backgroundColor: colors.white,
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    padding: 16,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.gray[800],
    marginBottom: 14,
  },
  sectionHeaderWithAction: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  sectionActionButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.primary[50],
  },
  sectionActionButtonDisabled: {
    opacity: 0.45,
  },
  sectionActionText: {
    color: colors.primary[700],
    fontSize: 12,
    fontWeight: "700",
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  sectionDescription: {
    color: colors.gray[500],
    fontSize: 14,
    marginTop: 6,
  },
  inlineLoading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 12,
  },
  inlineLoadingText: {
    color: colors.gray[600],
    fontSize: 14,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.gray[700],
    marginBottom: 8,
    marginTop: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.gray[200],
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.gray[900],
    backgroundColor: colors.gray[50],
    marginBottom: 10,
  },
  textArea: {
    minHeight: 110,
    textAlignVertical: "top",
  },
  inputError: {
    borderColor: colors.danger,
    backgroundColor: "#fef2f2",
  },
  errorText: {
    color: colors.danger,
    fontSize: 12,
    marginBottom: 8,
    marginTop: -4,
    marginLeft: 2,
  },
  row: {
    flexDirection: "row",
    gap: 12,
  },
  halfColumn: {
    flex: 1,
  },
  button: {
    marginHorizontal: 16,
    marginTop: 20,
    backgroundColor: colors.primary[600],
    borderRadius: 14,
    minHeight: 54,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
  },
  buttonDisabled: {
    backgroundColor: colors.primary[300],
  },
  buttonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: "700",
  },
});
