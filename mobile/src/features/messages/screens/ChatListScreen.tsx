import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { useAuth } from '../../auth/context/AuthContext';
import { messageService } from '../services/message.service';
import type { Conversation } from '../types/message.types';
import type { RootStackParamList } from '../../../navigation/RootNavigator';
import { useMessagesPeer } from '../context/MessagesPeerContext';

type ChatListNavigationProp = StackNavigationProp<RootStackParamList>;

export const ChatListScreen: React.FC = () => {
  const navigation = useNavigation<ChatListNavigationProp>();
  const auth = useAuth();
  const user = auth?.user;
  const { peerId, connected: peerConnected, error: peerError } = useMessagesPeer();
  const [copied, setCopied] = useState(false);
  const [remotePeerId, setRemotePeerId] = useState('');
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const userName = user?.firstName && user?.lastName 
    ? `${user.firstName} ${user.lastName}` 
    : user?.email ?? 'User';

  useEffect(() => {
    loadConversations();
  }, []);

  const loadConversations = async () => {
    try {
      setLoading(true);
      const data = await messageService.getConversations();
      setConversations(data);
    } catch (error) {
      console.error('Failed to load conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyPeerId = () => {
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleStartChat = () => {
    const input = remotePeerId.trim();
    if (!input) {
      return;
    }

    navigation.navigate('Chat', {
      peerId: input,
      peerName: `Peer ${input.slice(0, 12)}`,
    });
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
          <Text style={styles.peerIdLabel}>Your Peer ID (share full value):</Text>
          <View style={styles.peerIdRow}>
            <Text style={styles.peerId} selectable>{peerId || 'Loading peer id...'}</Text>
            <TouchableOpacity
              style={styles.copyButton}
              onPress={handleCopyPeerId}
            >
              <Text style={styles.copyButtonText}>
                {copied ? '✓' : 'Copy'}
              </Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.peerIdHint}>Copie ce peer id complet et colle-le sur l'autre appareil.</Text>
        </View>

        <View style={styles.connectBox}>
          <Text style={styles.peerIdLabel}>Connect to a peer:</Text>
          <TextInput
            style={styles.peerInput}
            placeholder="Paste full peer id from the other device"
            placeholderTextColor="#9ca3af"
            value={remotePeerId}
            onChangeText={setRemotePeerId}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <TouchableOpacity style={styles.connectButton} onPress={handleStartChat}>
            <Text style={styles.connectButtonText}>Open Chat</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.content}>
          {loading ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>Loading conversations...</Text>
            </View>
          ) : conversations.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No conversations yet</Text>
              <Text style={styles.emptySubtext}>
                Share your Peer ID to start messaging
              </Text>
            </View>
          ) : (
            conversations.map((conversation) => (
              <TouchableOpacity
                key={conversation._id}
                style={styles.conversationItem}
                onPress={() => navigation.navigate('Chat', {
                  peerId: conversation.participantId,
                  peerName: conversation.participantName,
                })}
              >
                <View style={styles.conversationContent}>
                  <Text style={styles.conversationName}>
                    {conversation.participantName}
                  </Text>
                  {conversation.lastMessage && (
                    <Text style={styles.lastMessage} numberOfLines={1}>
                      {conversation.lastMessage.content}
                    </Text>
                  )}
                </View>
                {conversation.unreadCount > 0 && (
                  <View style={styles.unreadBadge}>
                    <Text style={styles.unreadText}>
                      {conversation.unreadCount}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            ))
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
    fontSize: 10,
    fontFamily: 'Courier New',
    color: '#111827',
    flexShrink: 1,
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
  connectBox: {
    backgroundColor: '#fff7ed',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#fdba74',
    marginTop: 12,
  },
  peerInput: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#111827',
    marginBottom: 10,
  },
  connectButton: {
    backgroundColor: '#f97316',
    borderRadius: 6,
    paddingVertical: 11,
    alignItems: 'center',
  },
  connectButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '700',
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
  conversationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  conversationContent: {
    flex: 1,
  },
  conversationName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  lastMessage: {
    fontSize: 13,
    color: '#6b7280',
  },
  unreadBadge: {
    backgroundColor: '#2563eb',
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  unreadText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  errorBanner: {
    padding: 12,
    backgroundColor: '#fee2e2',
    borderTopWidth: 1,
    borderTopColor: '#fecaca',
  },
  errorText: {
    color: '#b91c1c',
    fontSize: 12,
  },
});
