import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native';

interface RideArrivalModalProps {
  visible: boolean;
  onConfirm: () => void;
  onDismiss: () => void;
  loading?: boolean;
}

export const RideArrivalModal: React.FC<RideArrivalModalProps> = ({
  visible,
  onConfirm,
  onDismiss,
  loading = false,
}) => (
  <Modal visible={visible} transparent animationType="fade">
    <View style={styles.overlay}>
      <View style={styles.card}>
        <Text style={styles.emoji}>🏁</Text>
        <Text style={styles.title}>Vous êtes arrivé à destination !</Text>
        <Text style={styles.subtitle}>Confirmez la fin du trajet pour notifier votre passager.</Text>
        <TouchableOpacity
          style={[styles.confirmButton, loading && styles.disabled]}
          onPress={onConfirm}
          disabled={loading}
        >
          <Text style={styles.confirmText}>{loading ? 'Enregistrement...' : "Confirmer l'arrivée"}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.dismissButton} onPress={onDismiss} disabled={loading}>
          <Text style={styles.dismissText}>Pas encore</Text>
        </TouchableOpacity>
      </View>
    </View>
  </Modal>
);

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  card: { backgroundColor: 'white', borderRadius: 20, padding: 28, width: '100%', alignItems: 'center' },
  emoji: { fontSize: 48, marginBottom: 12 },
  title: { fontSize: 20, fontWeight: '800', color: '#111827', textAlign: 'center', marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#6b7280', textAlign: 'center', marginBottom: 24 },
  confirmButton: { backgroundColor: '#2563eb', borderRadius: 12, paddingVertical: 14, width: '100%', alignItems: 'center', marginBottom: 12 },
  disabled: { opacity: 0.6 },
  confirmText: { color: 'white', fontWeight: '700', fontSize: 16 },
  dismissButton: { paddingVertical: 8 },
  dismissText: { color: '#6b7280', fontSize: 14 },
});
