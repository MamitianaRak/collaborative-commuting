import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NavigationProp } from "@react-navigation/native";
import { rideService } from "../services/ride.service";
import { RideCard } from "../components/RideCard";
import type { Ride } from "../types/ride.types";
import type { RootStackParamList } from "../../../navigation/RootNavigator";
import { useAuth } from "../../auth/context/AuthContext";
import { colors } from "../../../shared/theme";

const emptyStateMessage =
  "Aucun trajet proposé pour le moment. Créez un trajet pour le voir ici.";

type MyRidesNavigationProp = NavigationProp<RootStackParamList>;

export const MyRidesScreen: React.FC = () => {
  const { user } = useAuth();
  const navigation = useNavigation<MyRidesNavigationProp>();
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadRides = useCallback(async () => {
    if (!user?._id) {
      setRides([]);
      setError("Utilisateur non connecté.");
      setLoading(false);
      return;
    }

    try {
      const response = await rideService.getUserRides(user._id);
      setRides(response.ridesAsDriver ?? []);
      setError(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur inconnue";
      setError(`Impossible de charger vos trajets. ${message}`);
    } finally {
      setLoading(false);
    }
  }, [user?._id]);

  useEffect(() => {
    loadRides();
  }, [loadRides]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadRides();
    setRefreshing(false);
  }, [loadRides]);

  const emptyMessage = useMemo(() => {
    if (loading) return "Chargement...";
    if (error) return error;
    return emptyStateMessage;
  }, [loading, error]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Mes trajets proposés</Text>
          <Text style={styles.subtitle}>
            Retrouvez tous les trajets que vous avez proposés.
          </Text>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator color={colors.primary[600]} />
            <Text style={styles.loadingText}>Chargement des trajets...</Text>
          </View>
        ) : (
          <FlatList
            data={rides}
            keyExtractor={(item) => item._id}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor={colors.primary[600]}
              />
            }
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
        )}
      </View>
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
  },
  header: {
    paddingTop: 12,
    paddingBottom: 8,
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
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  loadingText: {
    color: colors.gray[600],
    fontSize: 14,
  },
  listContent: {
    paddingVertical: 12,
    paddingBottom: 24,
  },
  emptyContainer: {
    paddingVertical: 32,
    alignItems: "center",
  },
  emptyText: {
    color: colors.gray[500],
    fontSize: 14,
    textAlign: "center",
  },
});
