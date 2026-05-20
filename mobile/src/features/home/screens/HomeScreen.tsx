import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { Search, PlusCircle, Star, MessageSquare } from "lucide-react-native";
import { useAuth } from "../../auth/context/AuthContext";
import { colors } from "../../../shared/theme";
import type { MainTabParamList } from "../../../navigation/RootNavigator";

type HomeNavigationProp = BottomTabNavigationProp<MainTabParamList, "Home">;

export const HomeScreen: React.FC = () => {
  const { user } = useAuth();
  const navigation = useNavigation<HomeNavigationProp>();

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.greeting} testID="home-greeting">
          Bonjour{user?.firstName ? `, ${user.firstName}` : ""} !
        </Text>
        <Text style={styles.subtitle}>Où allez-vous aujourd'hui ?</Text>
      </View>

      <View style={styles.quickActions}>
        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigation.navigate("Search")}
        >
          <View style={styles.actionIconContainer}>
            <Search size={28} color={colors.primary[600]} />
          </View>
          <Text style={styles.actionTitle}>Rechercher</Text>
          <Text style={styles.actionDescription}>Trouver un trajet</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigation.navigate("CreateRide")}
        >
          <View style={styles.actionIconContainer}>
            <PlusCircle size={28} color={colors.primary[600]} />
          </View>
          <Text style={styles.actionTitle}>Proposer</Text>
          <Text style={styles.actionDescription}>Publier un trajet</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsSection}>
        <Text style={styles.sectionTitle}>Vos statistiques</Text>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Star size={20} color={colors.warning} />
            <Text style={styles.statValue}>
              {user?.rating?.toFixed(1) || "0"}
            </Text>
            <Text style={styles.statLabel}>Note</Text>
          </View>
          <View style={styles.statItem}>
            <MessageSquare size={20} color={colors.primary[500]} />
            <Text style={styles.statValue}>{user?.ratingCount || 0}</Text>
            <Text style={styles.statLabel}>Avis</Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.gray[100],
  },
  header: {
    backgroundColor: colors.primary[600],
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 30,
  },
  greeting: {
    fontSize: 26,
    fontWeight: "bold",
    color: colors.white,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: "rgba(255,255,255,0.8)",
  },
  quickActions: {
    flexDirection: "row",
    paddingHorizontal: 16,
    marginTop: -20,
    gap: 12,
  },
  actionCard: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 20,
    alignItems: "center",
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  actionIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary[50],
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.gray[800],
  },
  actionDescription: {
    fontSize: 12,
    color: colors.gray[400],
    marginTop: 4,
  },
  statsSection: {
    margin: 16,
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 20,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.gray[800],
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  statItem: {
    alignItems: "center",
    gap: 4,
  },
  statValue: {
    fontSize: 24,
    fontWeight: "bold",
    color: colors.primary[600],
  },
  statLabel: {
    fontSize: 14,
    color: colors.gray[500],
  },
});
