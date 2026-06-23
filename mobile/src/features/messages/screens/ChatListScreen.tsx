import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { useAuth } from '../../auth/context/AuthContext';
import { peerService } from '../services/message.service';
import { rideService } from '../../rides/services/ride.service';
import type { RootStackParamList } from '../../../navigation/RootNavigator';
import { useMessagesPeer } from '../context/MessagesPeerContext';
import type { PopulatedBooking } from '../../rides/types/ride.types';

type ChatListNavigationProp = StackNavigationProp<RootStackParamList>;

export const ChatListScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<ChatListNavigationProp>();
  const auth = useAuth();
  const user = auth?.user;
  const { connected: peerConnected, error: peerError } = useMessagesPeer();
  const [bookings, setBookings] = useState<PopulatedBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const userName = user?.firstName && user?.lastName
    ? `${user.firstName} ${user.lastName}`
    : user?.email ?? 'User';

  useEffect(() => {
    loadBookings();
  }, []);

  const loadBookings = async () => {
    if (!user?._id) return;
    try {
      setLoading(true);
      const data = await rideService.getUserBookings(user._id);
      const confirmed = data.asPassenger.filter((b) => b.status === 'confirmed');
      setBookings(confirmed);
    } catch (err) {
      console.error('Failed to load bookings:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenChat = async (booking: PopulatedBooking) => {
    if (openingId) return;
    setOpeningId(booking._id);
    try {
      const access = await rideService.getChatAccess(booking.ride._id);
      if (!access.allowed || !access.partnerId) return;
      const peerId = await peerService.getPeerByUserId(access.partnerId);
      if (!peerId) return;
      navigation.navigate('Chat', {
        peerId,
        peerName: access.partnerName,
        rideId: booking.ride._id,
      });
    } finally {
      setOpeningId(null);
    }
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Text style={styles.greeting}>Bonjour, {userName}</Text>
        <Text style={styles.headerTitle}>Messages</Text>
        <View style={styles.statusCard}>
          <View style={[styles.statusDot, { backgroundColor: peerConnected ? '#10b981' : '#ef4444' }]} />
          <Text style={styles.statusText}>{peerConnected ? 'Connecté' : 'Déconnecté'}</Text>
        </View>
      </View>

      <ScrollView style={styles.content}>
        {loading ? (
          <View style={styles.emptyContainer}>
            <ActivityIndicator color="#2563eb" />
            <Text style={styles.emptyText}>Chargement...</Text>
          </View>
        ) : bookings.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>Aucune conversation active</Text>
            <Text style={styles.emptySubtext}>
              Les conversations apparaissent automatiquement une fois votre réservation confirmée
            </Text>
          </View>
        ) : (
          bookings.map((booking) => {
            const isOpening = openingId === booking._id;
            const driverName = `${booking.ride.driver.firstName} ${booking.ride.driver.lastName}`;
            return (
              <TouchableOpacity
                key={booking._id}
                style={styles.conversationItem}
                onPress={() => handleOpenChat(booking)}
                disabled={!!openingId}
              >
                <View style={styles.conversationContent}>
                  <Text style={styles.conversationName}>{driverName}</Text>
                  <Text style={styles.conversationSub}>
                    {booking.ride.departure} → {booking.ride.destination}
                  </Text>
                </View>
                {isOpening && <ActivityIndicator size="small" color="#2563eb" />}
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      {peerError ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{peerError}</Text>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: { backgroundColor: 'white', paddingHorizontal: 16, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  greeting: { fontSize: 14, fontWeight: '500', color: '#6b7280', marginBottom: 8 },
  headerTitle: { fontSize: 20, fontWeight: '600', marginBottom: 16, color: '#111827' },
  statusCard: { backgroundColor: '#eff6ff', borderRadius: 8, padding: 12, flexDirection: 'row', alignItems: 'center' },
  statusDot: { width: 8, height: 8, borderRadius: 4, marginRight: 8 },
  statusText: { fontSize: 14, fontWeight: '500', color: '#374151' },
  content: { flex: 1 },
  emptyContainer: { alignItems: 'center', paddingVertical: 40, paddingHorizontal: 16, gap: 12 },
  emptyText: { fontSize: 16, fontWeight: '600', color: '#111827', marginTop: 8 },
  emptySubtext: { fontSize: 14, color: '#4b5563', textAlign: 'center' },
  conversationItem: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  conversationContent: { flex: 1 },
  conversationName: { fontSize: 16, fontWeight: '600', color: '#111827', marginBottom: 2 },
  conversationSub: { fontSize: 13, color: '#6b7280' },
  errorBanner: { padding: 12, backgroundColor: '#fee2e2', borderTopWidth: 1, borderTopColor: '#fecaca' },
  errorText: { color: '#b91c1c', fontSize: 12 },
});
