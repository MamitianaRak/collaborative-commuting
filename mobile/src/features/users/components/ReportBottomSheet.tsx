import React, { useState } from 'react';
import {
  Alert,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { reportService, type ReportReason } from '../services/report.service';
import { colors } from '../../../shared/theme';

interface ReportBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  userId: string;
  userName: string;
}

const REASONS: { value: ReportReason; label: string }[] = [
  { value: 'inappropriate_behavior', label: 'Comportement inapproprie' },
  { value: 'no_show', label: 'Absence au rendez-vous' },
  { value: 'fraud', label: 'Fraude' },
  { value: 'other', label: 'Autre' },
];

export const ReportBottomSheet: React.FC<ReportBottomSheetProps> = ({
  visible,
  onClose,
  userId,
  userName,
}) => {
  const [selectedReason, setSelectedReason] = useState<ReportReason | null>(null);
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleClose = () => {
    setSelectedReason(null);
    setDescription('');
    onClose();
  };

  const handleSubmit = async () => {
    if (!selectedReason) {
      Alert.alert('Erreur', 'Veuillez selectionner une raison.');
      return;
    }

    setIsSubmitting(true);
    try {
      await reportService.reportUser(userId, {
        reason: selectedReason,
        description: description.trim() || undefined,
      });
      Alert.alert('Signalement envoye', 'Votre signalement a ete transmis.', [
        { text: 'OK', onPress: handleClose },
      ]);
    } catch {
      Alert.alert('Erreur', 'Impossible d\'envoyer le signalement. Reessayez plus tard.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={handleClose}
      />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <Text style={styles.title}>Signaler {userName}</Text>
        <Text style={styles.subtitle}>Selectionnez la raison du signalement</Text>

        <View style={styles.reasonList}>
          {REASONS.map((item) => (
            <TouchableOpacity
              key={item.value}
              style={[
                styles.reasonItem,
                selectedReason === item.value && styles.reasonItemSelected,
              ]}
              onPress={() => setSelectedReason(item.value)}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.radioCircle,
                  selectedReason === item.value && styles.radioCircleSelected,
                ]}
              />
              <Text
                style={[
                  styles.reasonLabel,
                  selectedReason === item.value && styles.reasonLabelSelected,
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TextInput
          style={styles.descriptionInput}
          placeholder="Description (optionnel)"
          placeholderTextColor={colors.gray[400]}
          multiline
          numberOfLines={3}
          value={description}
          onChangeText={setDescription}
          textAlignVertical="top"
        />

        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={handleClose}
            activeOpacity={0.7}
          >
            <Text style={styles.cancelButtonText}>Annuler</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.submitButton,
              (!selectedReason || isSubmitting) && styles.submitButtonDisabled,
            ]}
            onPress={handleSubmit}
            disabled={!selectedReason || isSubmitting}
            activeOpacity={0.7}
          >
            <Text style={styles.submitButtonText}>
              {isSubmitting ? 'Envoi...' : 'Signaler'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 36,
    gap: 14,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.gray[300],
    alignSelf: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.gray[900],
  },
  subtitle: {
    fontSize: 14,
    color: colors.gray[500],
    marginTop: -8,
  },
  reasonList: {
    gap: 8,
  },
  reasonItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.gray[200],
    backgroundColor: colors.gray[50],
  },
  reasonItemSelected: {
    borderColor: colors.danger,
    backgroundColor: colors.danger + '10',
  },
  radioCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: colors.gray[400],
  },
  radioCircleSelected: {
    borderColor: colors.danger,
    backgroundColor: colors.danger,
  },
  reasonLabel: {
    fontSize: 14,
    color: colors.gray[700],
    fontWeight: '500',
  },
  reasonLabelSelected: {
    color: colors.danger,
    fontWeight: '600',
  },
  descriptionInput: {
    borderWidth: 1,
    borderColor: colors.gray[200],
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    color: colors.gray[900],
    backgroundColor: colors.gray[50],
    minHeight: 80,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.gray[200],
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.gray[600],
  },
  submitButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: colors.danger,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    backgroundColor: colors.gray[300],
  },
  submitButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.white,
  },
});
