import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useAuth } from '../../auth/context/AuthContext';

export const ChatListScreen: React.FC = () => {
  const auth = useAuth();
  const user = auth?.user;
  const [copied, setCopied] = useState(false);
  const peerConnected = true;
  const peerId = `user-${user?._id?.slice(0, 8) ?? 'xxxxxx'}`;
  const userName = user?.firstName && user?.lastName 
    ? `${user.firstName} ${user.lastName}` 
    : user?.email ?? 'User';

  const handleCopyPeerId = () => {
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.greeting}>Hello, {userName}</Text>
        <Text style={styles.headerTitle}>Messages</Text>

        <View style={styles.statusCard}>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: peerConnected ? '#10b981' : '#ef4444' },
            ]}
          />
          <Text style={styles.statusText}>
            {peerConnected ? 'Connected' : 'Disconnected'}
          </Text>
        </View>

        <View style={styles.peerIdBox}>
          <Text style={styles.peerIdLabel}>Your Peer ID:</Text>
          <View style={styles.peerIdRow}>
            <Text style={styles.peerId}>{peerId}</Text>
            <TouchableOpacity
              style={styles.copyButton}
              onPress={handleCopyPeerId}
            >
              <Text style={styles.copyButtonText}>
                {copied ? '✓' : 'Copy'}
              </Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.peerIdHint}>Share this ID to start chatting</Text>
        </View>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No conversations yet</Text>
          <Text style={styles.emptySubtext}>
            Share your Peer ID to start messaging
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    backgroundColor: 'white',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  greeting: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6b7280',
    marginBottom: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 16,
    color: '#111827',
  },
  statusCard: {
    backgroundColor: '#eff6ff',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  peerIdBox: {
    backgroundColor: '#eff6ff',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  peerIdLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4b5563',
    marginBottom: 8,
  },
  peerIdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 8,
  },
  peerId: {
    flex: 1,
    fontSize: 12,
    fontFamily: 'Courier New',
    color: '#111827',
  },
  copyButton: {
    backgroundColor: '#2563eb',
    padding: 8,
    borderRadius: 4,
    marginLeft: 8,
  },
  copyButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  peerIdHint: {
    fontSize: 11,
    color: '#9ca3af',
  },
  content: {
    flex: 1,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 16,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#4b5563',
    marginTop: 8,
    textAlign: 'center',
  },
});
