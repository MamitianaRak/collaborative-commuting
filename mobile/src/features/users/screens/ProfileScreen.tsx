import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from "react-native";
import {
  User,
  Star,
  Mail,
  Phone,
  Calendar,
  ChevronRight,
  Car,
  Bookmark,
  Edit,
  LogOut,
  UserX,
} from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import type { NavigationProp } from "@react-navigation/native";
import { useAuth } from "../../auth/context/AuthContext";
import type { RootStackParamList } from "../../../navigation/RootNavigator";
import { colors } from "../../../shared/theme";
import { reportService, type BlockedUser } from "../services/report.service";

export const ProfileScreen: React.FC = () => {
  const { user, logout } = useAuth();
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const [blockedUsers, setBlockedUsers] = useState<BlockedUser[]>([]);
  const [unblockingId, setUnblockingId] = useState<string | null>(null);

  useEffect(() => {
    reportService.getBlockedUsers().then(setBlockedUsers).catch(() => {});
  }, []);

  const handleUnblock = async (userId: string) => {
    setUnblockingId(userId);
    try {
      await reportService.unblockUser(userId);
      setBlockedUsers((prev) => prev.filter((u) => u._id !== userId));
    } catch {
      Alert.alert("Erreur", "Impossible de débloquer cet utilisateur");
    } finally {
      setUnblockingId(null);
    }
  };

  const handleLogout = () => {
    Alert.alert("Déconnexion", "Êtes-vous sûr de vouloir vous déconnecter ?", [
      { text: "Annuler", style: "cancel" },
      {
        text: "Déconnexion",
        style: "destructive",
        onPress: () => logout(),
      },
    ]);
  };

  const fullName =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    "Utilisateur";

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.avatar}>
          <User size={36} color={colors.white} />
        </View>
        <Text style={styles.name}>{fullName}</Text>
        <View style={styles.ratingContainer}>
          <Star size={14} color={colors.warning} fill={colors.warning} />
          <Text style={styles.ratingText}>
            {user?.rating?.toFixed(1) || "0"} ({user?.ratingCount || 0} avis)
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Informations</Text>

        <View style={styles.infoRow}>
          <View style={styles.infoLeft}>
            <Mail size={16} color={colors.gray[400]} />
            <Text style={styles.infoLabel}>Email</Text>
          </View>
          <Text style={styles.infoValue}>{user?.email}</Text>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoLeft}>
            <Phone size={16} color={colors.gray[400]} />
            <Text style={styles.infoLabel}>Téléphone</Text>
          </View>
          <Text style={styles.infoValue}>{user?.phone || "Non renseigné"}</Text>
        </View>

        {user?.createdAt && (
          <View style={styles.infoRow}>
            <View style={styles.infoLeft}>
              <Calendar size={16} color={colors.gray[400]} />
              <Text style={styles.infoLabel}>Membre depuis</Text>
            </View>
            <Text style={styles.infoValue}>
              {new Date(user.createdAt).toLocaleDateString("fr-FR", {
                month: "long",
                year: "numeric",
              })}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.section}>
        <TouchableOpacity style={styles.menuItem}>
          <View style={styles.menuLeft}>
            <Edit size={18} color={colors.primary[600]} />
            <Text style={styles.menuText}>Modifier mon profil</Text>
          </View>
          <ChevronRight size={18} color={colors.gray[300]} />
        </TouchableOpacity>

        <TouchableOpacity
          testID="profile-my-rides"
          style={styles.menuItem}
          onPress={() => navigation.navigate("MyRides")}
        >
          <View style={styles.menuLeft}>
            <Car size={18} color={colors.primary[600]} />
            <Text style={styles.menuText}>Mes trajets</Text>
          </View>
          <ChevronRight size={18} color={colors.gray[300]} />
        </TouchableOpacity>

        <TouchableOpacity
          testID="profile-my-reservations"
          style={styles.menuItem}
          onPress={() => navigation.navigate("MyReservations")}
        >
          <View style={styles.menuLeft}>
            <Bookmark size={18} color={colors.primary[600]} />
            <Text style={styles.menuText}>Mes réservations</Text>
          </View>
          <ChevronRight size={18} color={colors.gray[300]} />
        </TouchableOpacity>
      </View>

      {blockedUsers.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <UserX size={16} color={colors.gray[500]} />
            <Text style={styles.sectionTitle}>Utilisateurs bloqués</Text>
          </View>
          {blockedUsers.map((blocked) => (
            <View key={blocked._id} style={styles.blockedRow}>
              <View style={styles.blockedAvatar}>
                <Text style={styles.blockedInitials}>
                  {blocked.firstName[0]}{blocked.lastName[0]}
                </Text>
              </View>
              <Text style={styles.blockedName}>
                {blocked.firstName} {blocked.lastName}
              </Text>
              <TouchableOpacity
                onPress={() => handleUnblock(blocked._id)}
                disabled={unblockingId === blocked._id}
                style={styles.unblockButton}
              >
                <Text style={styles.unblockText}>
                  {unblockingId === blocked._id ? "..." : "Débloquer"}
                </Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <LogOut size={18} color={colors.danger} />
        <Text style={styles.logoutText}>Se déconnecter</Text>
      </TouchableOpacity>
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
    alignItems: "center",
    paddingTop: 60,
    paddingBottom: 30,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  name: {
    fontSize: 22,
    fontWeight: "bold",
    color: colors.white,
  },
  ratingContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 8,
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  ratingText: {
    color: colors.white,
    fontSize: 14,
  },
  section: {
    backgroundColor: colors.white,
    margin: 16,
    borderRadius: 12,
    overflow: "hidden",
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.gray[800],
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[100],
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[100],
  },
  infoLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  infoLabel: {
    fontSize: 14,
    color: colors.gray[500],
  },
  infoValue: {
    fontSize: 14,
    color: colors.gray[800],
    fontWeight: "500",
    flex: 1,
    textAlign: "right",
  },
  menuItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[100],
  },
  menuLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  menuText: {
    fontSize: 16,
    color: colors.gray[800],
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    margin: 16,
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.danger,
  },
  logoutText: {
    color: colors.danger,
    fontSize: 16,
    fontWeight: "600",
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[100],
  },
  blockedRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[100],
    gap: 10,
  },
  blockedAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.gray[200],
    alignItems: "center",
    justifyContent: "center",
  },
  blockedInitials: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.gray[600],
  },
  blockedName: {
    flex: 1,
    fontSize: 14,
    color: colors.gray[800],
    fontWeight: "500",
  },
  unblockButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.gray[200],
    backgroundColor: colors.gray[50],
  },
  unblockText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.gray[600],
  },
});
