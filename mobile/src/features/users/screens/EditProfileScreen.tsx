import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  Image,
  Switch,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import { useNavigation } from "@react-navigation/native";
import { Camera, User, Music, VolumeX, PawPrint, Cigarette } from "lucide-react-native";
import { useAuth } from "../../auth/context/AuthContext";
import { userService } from "../services/user.service";
import { colors } from "../../../shared/theme";
import type { UserPreferences } from "../../auth/types/auth.types";

const DEFAULT_PREFERENCES: UserPreferences = {
  music: false,
  silence: false,
  animals: false,
  smoker: false,
};

const PREFERENCE_OPTIONS: {
  key: keyof UserPreferences;
  icon: typeof Music;
  label: string;
  description: string;
}[] = [
  { key: "music", icon: Music, label: "Musique", description: "J'aime écouter de la musique pendant le trajet" },
  { key: "silence", icon: VolumeX, label: "Silence", description: "Je préfère les trajets calmes, sans discussion" },
  { key: "animals", icon: PawPrint, label: "Animaux", description: "J'accepte les animaux de compagnie à bord" },
  { key: "smoker", icon: Cigarette, label: "Fumeur", description: "Il est possible de fumer pendant le trajet" },
];

export const EditProfileScreen: React.FC = () => {
  const { user, updateUser } = useAuth();
  const navigation = useNavigation();

  const [firstName, setFirstName] = useState(user?.firstName || "");
  const [lastName, setLastName] = useState(user?.lastName || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [photo, setPhoto] = useState(user?.photo || "");
  const [preferences, setPreferences] = useState<UserPreferences>({
    ...DEFAULT_PREFERENCES,
    ...user?.preferences,
  });
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const handlePickPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Permission refusée", "Autorisez l'accès à la galerie dans les paramètres.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setUploadingPhoto(true);
      try {
        const mimeType = asset.mimeType || "image/jpeg";
        const updated = await userService.uploadPhoto(user!._id, asset.uri, mimeType);
        setPhoto(updated.photo || "");
        await updateUser({ photo: updated.photo });
        Alert.alert("Succès", "Photo mise à jour avec succès");
      } catch {
        Alert.alert("Erreur", "Impossible d'uploader la photo");
      } finally {
        setUploadingPhoto(false);
      }
    }
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await userService.updateProfile(user._id, { firstName, lastName, phone, bio, preferences });
      await updateUser({ firstName, lastName, phone, bio, preferences });
      Alert.alert("Succès", "Profil mis à jour avec succès", [
        { text: "OK", onPress: () => navigation.goBack() },
      ]);
    } catch {
      Alert.alert("Erreur", "Impossible de mettre à jour le profil");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>

        {/* Photo */}
        <View style={styles.photoSection}>
          <TouchableOpacity onPress={handlePickPhoto} disabled={uploadingPhoto} style={styles.photoContainer}>
            {photo ? (
              <Image source={{ uri: photo }} style={styles.photo} />
            ) : (
              <View style={styles.photoPlaceholder}>
                <User size={40} color={colors.primary[400]} />
              </View>
            )}
            <View style={styles.cameraButton}>
              {uploadingPhoto ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Camera size={16} color={colors.white} />
              )}
            </View>
          </TouchableOpacity>
          <Text style={styles.photoHint}>Appuyer pour changer la photo</Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          <View style={styles.field}>
            <Text style={styles.label}>Prénom</Text>
            <TextInput
              style={styles.input}
              value={firstName}
              onChangeText={setFirstName}
              placeholder="Votre prénom"
              placeholderTextColor={colors.gray[400]}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Nom</Text>
            <TextInput
              style={styles.input}
              value={lastName}
              onChangeText={setLastName}
              placeholder="Votre nom"
              placeholderTextColor={colors.gray[400]}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Téléphone</Text>
            <TextInput
              style={styles.input}
              value={phone}
              onChangeText={setPhone}
              placeholder="+261340000000"
              placeholderTextColor={colors.gray[400]}
              keyboardType="phone-pad"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Bio</Text>
            <TextInput
              style={[styles.input, styles.bioInput]}
              value={bio}
              onChangeText={setBio}
              placeholder="Parlez-nous de vous..."
              placeholderTextColor={colors.gray[400]}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>
        </View>

        {/* Preferences */}
        <View style={styles.form}>
          <Text style={styles.sectionTitle}>Préférences de trajet</Text>
          {PREFERENCE_OPTIONS.map(({ key, icon: Icon, label, description }, index) => (
            <View
              key={key}
              style={[styles.preferenceRow, index === PREFERENCE_OPTIONS.length - 1 && styles.preferenceRowLast]}
            >
              <View style={styles.preferenceInfo}>
                <Icon size={20} color={colors.gray[500]} />
                <View style={styles.preferenceText}>
                  <Text style={styles.preferenceLabel}>{label}</Text>
                  <Text style={styles.preferenceDescription}>{description}</Text>
                </View>
              </View>
              <Switch
                value={preferences[key]}
                onValueChange={(value) => setPreferences((prev) => ({ ...prev, [key]: value }))}
                trackColor={{ false: colors.gray[300], true: colors.primary[600] }}
                thumbColor={colors.white}
              />
            </View>
          ))}
        </View>

        <TouchableOpacity
          style={[styles.saveButton, saving && styles.saveButtonDisabled]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.saveButtonText}>Enregistrer</Text>
          )}
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.gray[100],
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  photoSection: {
    alignItems: "center",
    marginBottom: 28,
  },
  photoContainer: {
    position: "relative",
    width: 100,
    height: 100,
    marginBottom: 8,
  },
  photo: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  photoPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.primary[100],
    alignItems: "center",
    justifyContent: "center",
  },
  cameraButton: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary[600],
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  photoHint: {
    fontSize: 12,
    color: colors.gray[500],
  },
  form: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    gap: 16,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.gray[700],
  },
  input: {
    borderWidth: 1,
    borderColor: colors.gray[200],
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.gray[800],
    backgroundColor: colors.gray[50],
  },
  bioInput: {
    height: 100,
    paddingTop: 10,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.gray[700],
  },
  preferenceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[100],
  },
  preferenceRowLast: {
    borderBottomWidth: 0,
    paddingBottom: 0,
  },
  preferenceInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
    marginRight: 12,
  },
  preferenceText: {
    flex: 1,
    gap: 2,
  },
  preferenceLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.gray[800],
  },
  preferenceDescription: {
    fontSize: 12,
    color: colors.gray[500],
  },
  saveButton: {
    backgroundColor: colors.primary[600],
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: "700",
  },
});
