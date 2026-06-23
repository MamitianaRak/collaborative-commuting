import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RouteProp } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import type { RootStackParamList } from '../../../navigation/RootNavigator';
import { useMessagesPeer } from '../context/MessagesPeerContext';
import { useP2PConnection } from '../hooks/useP2PConnection';
import { usePeerCall } from '../hooks/usePeerCall';
import { CallBar } from '../components/CallBar';
import type { P2PMessage } from '../hooks/useP2PConnection';

type ChatScreenRouteProp = RouteProp<RootStackParamList, 'Chat'>;
type ChatScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Chat'>;

type Props = { route: ChatScreenRouteProp; navigation: ChatScreenNavigationProp };

export const ChatScreen: React.FC<Props> = ({ route, navigation }) => {
  const { peerId: remotePeerId, peerName, rideId } = route.params;
  const insets = useSafeAreaInsets();

  const {
    peer,
    peerId: myPeerId,
    connected,
    error,
    getMessages,
    addMessage,
    completedRideIds,
  } = useMessagesPeer();

  const [draft, setDraft] = useState('');

  // Ride is done if driver confirmed or passenger received ride_completed
  const rideCompleted = completedRideIds.includes(rideId) || completedRideIds.includes(remotePeerId);

  const { sendMessage } = useP2PConnection({
    peer,
    myPeerId,
    remotePeerId,
    onLocationUpdate: () => {},
    onRideCompleted: () => {},
  });

  const p2pMessages = getMessages(remotePeerId);

  const {
    callStatus,
    incomingCallerId,
    isMuted,
    callDuration,
    error: callError,
    startCall,
    answerCall,
    rejectCall,
    endCall,
    toggleMute,
  } = usePeerCall({ peer, remotePeerId });

  useEffect(() => {
    navigation.setOptions?.({ title: peerName || 'Chat' });
  }, [navigation, peerName]);

  const handleSend = () => {
    const content = draft.trim();
    if (!content || rideCompleted) return;
    sendMessage(content);
    addMessage(remotePeerId, {
      id: `msg-${myPeerId}-${Date.now()}`,
      sender: myPeerId,
      content,
      timestamp: new Date().toISOString(),
    });
    setDraft('');
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>‹</Text>
        </TouchableOpacity>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarInitial}>
            {(peerName || 'I').charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.headerInfo}>
          <Text style={styles.title}>{peerName || 'Conversation'}</Text>
          <View style={styles.statusRow}>
            <View style={[styles.statusDot, { backgroundColor: connected ? '#10b981' : '#ef4444' }]} />
            <Text style={styles.statusText}>{connected ? 'En ligne' : 'Hors ligne'}</Text>
          </View>
        </View>
      </View>

      {rideCompleted && (
        <View style={styles.completedBanner}>
          <Text style={styles.completedText}>🏁 Trajet terminé — conversation fermée</Text>
        </View>
      )}

      <CallBar
        callStatus={callStatus}
        incomingCallerId={incomingCallerId}
        remotePeerId={remotePeerId}
        callDuration={callDuration}
        isMuted={isMuted}
        error={callError}
        onStartCall={startCall}
        onAnswerCall={answerCall}
        onRejectCall={rejectCall}
        onEndCall={endCall}
        onToggleMute={toggleMute}
      />

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <ScrollView style={styles.messagesList} contentContainerStyle={styles.messagesContent}>
        {p2pMessages.length === 0 ? (
          <View style={styles.emptyStateContainer}>
            <View style={styles.emptyStateAvatar}>
              <Text style={styles.emptyStateAvatarText}>
                {(peerName || 'I').charAt(0).toUpperCase()}
              </Text>
            </View>
            <Text style={styles.emptyStatePrimary}>
              Début de votre conversation avec {peerName || 'votre interlocuteur'}
            </Text>
            <Text style={styles.emptyStateSecondary}>Envoyez un message pour commencer</Text>
          </View>
        ) : (
          p2pMessages.map((message: P2PMessage) => {
            const isMine = message.sender === myPeerId;
            return (
              <View
                key={message.id}
                style={[styles.messageBubble, isMine ? styles.myMessage : styles.theirMessage]}
              >
                {!isMine && <Text style={styles.messageSender}>{peerName || 'Interlocuteur'}</Text>}
                <Text style={[styles.messageText, isMine && styles.myMessageText]}>{message.content}</Text>
                <Text style={[styles.messageTime, isMine && styles.myMessageTime]}>
                  {new Date(message.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </Text>
              </View>
            );
          })
        )}
      </ScrollView>

      {!rideCompleted && (
        <View style={[styles.inputBar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
          <TextInput
            style={styles.input}
            placeholder="Écrire un message..."
            placeholderTextColor="#9ca3af"
            value={draft}
            onChangeText={setDraft}
            multiline
          />
          <TouchableOpacity
            style={[styles.sendButton, !draft.trim() && styles.sendButtonDisabled]}
            onPress={handleSend}
            disabled={!draft.trim()}
          >
            <Text style={styles.sendButtonIcon}>➤</Text>
          </TouchableOpacity>
        </View>
      )}

    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f1f5f9' },
  header: {
    paddingTop: 52,
    paddingHorizontal: 16,
    paddingBottom: 14,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backButton: { color: '#2563eb', fontSize: 26, fontWeight: '400', lineHeight: 28, marginRight: 2 },
  avatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2563eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: { color: 'white', fontSize: 18, fontWeight: '700' },
  headerInfo: { flex: 1 },
  title: { fontSize: 17, fontWeight: '700', color: '#111827' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3 },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { fontSize: 12, color: '#6b7280' },
  completedBanner: {
    backgroundColor: '#f0fdf4',
    borderBottomWidth: 1,
    borderBottomColor: '#bbf7d0',
    padding: 12,
    alignItems: 'center',
  },
  completedText: { color: '#166534', fontWeight: '600', fontSize: 13 },
  errorBox: { marginHorizontal: 16, marginTop: 10, padding: 10, borderRadius: 8, backgroundColor: '#fee2e2' },
  errorText: { color: '#b91c1c', fontSize: 12 },
  messagesList: { flex: 1 },
  messagesContent: { padding: 16, gap: 8, paddingBottom: 24 },
  emptyStateContainer: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: 24 },
  emptyStateAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#dbeafe',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyStateAvatarText: { color: '#2563eb', fontSize: 28, fontWeight: '700' },
  emptyStatePrimary: { fontSize: 15, fontWeight: '600', color: '#374151', textAlign: 'center', marginBottom: 6 },
  emptyStateSecondary: { fontSize: 13, color: '#9ca3af', textAlign: 'center' },
  messageBubble: { maxWidth: '80%', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10 },
  myMessage: { alignSelf: 'flex-end', backgroundColor: '#2563eb' },
  theirMessage: {
    alignSelf: 'flex-start',
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  messageSender: { fontSize: 11, fontWeight: '700', color: '#2563eb', marginBottom: 3 },
  messageText: { fontSize: 15, color: '#111827', lineHeight: 21 },
  myMessageText: { color: 'white' },
  messageTime: { marginTop: 5, fontSize: 10, color: '#94a3b8', alignSelf: 'flex-end' },
  myMessageTime: { color: 'rgba(255,255,255,0.65)' },
  inputBar: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    color: '#111827',
    fontSize: 15,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#2563eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: { backgroundColor: '#93c5fd' },
  sendButtonIcon: { color: 'white', fontSize: 16, marginLeft: 2 },
});
