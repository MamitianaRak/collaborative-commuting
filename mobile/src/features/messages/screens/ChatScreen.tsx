import React, { useEffect, useMemo, useState } from 'react';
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
import type { RouteProp } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import type { RootStackParamList } from '../../../navigation/RootNavigator';
import { useAuth } from '../../auth/context/AuthContext';
import { useMessagesPeer } from '../context/MessagesPeerContext';
import { useP2PConnection, type P2PMessage } from '../hooks/useP2PConnection';
import { usePeerCall } from '../hooks/usePeerCall';
import { CallBar } from '../components/CallBar';

type ChatScreenRouteProp = RouteProp<RootStackParamList, 'Chat'>;
type ChatScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Chat'>;

type Props = {
  route: ChatScreenRouteProp;
  navigation: ChatScreenNavigationProp;
};

export const ChatScreen: React.FC<Props> = ({ route, navigation }) => {
  const { peerId: remotePeerId, peerName } = route.params;
  const auth = useAuth();
  const user = auth?.user;
  const currentUserName = useMemo(
    () =>
      user?.firstName && user?.lastName
        ? `${user.firstName} ${user.lastName}`
        : user?.email || 'Moi',
    [user],
  );
  const { peer, peerId: myPeerId, connected, error } = useMessagesPeer();
  const { messages: p2pMessages, sendMessage } = useP2PConnection({
    peer,
    myPeerId,
    remotePeerId,
  });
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
  const [draft, setDraft] = useState('');

  useEffect(() => {
    navigation.setOptions?.({ title: peerName || 'Chat' });
  }, [navigation, peerName]);

  const handleSend = () => {
    const content = draft.trim();
    if (!content) {
      return;
    }

    sendMessage(content);
    setDraft('');
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>Back</Text>
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.title}>{peerName || 'Conversation'}</Text>
          <Text style={styles.subtitle}>Me: {myPeerId || 'loading...'}</Text>
          <Text style={styles.subtitle}>Peer: {remotePeerId}</Text>
        </View>
      </View>

      <View style={styles.statusRow}>
        <View style={[styles.statusDot, { backgroundColor: connected ? '#10b981' : '#ef4444' }]} />
        <Text style={styles.statusText}>{connected ? 'Connected' : 'Disconnected'}</Text>
      </View>

      <View style={styles.peerBanner}>
        <Text style={styles.peerBannerText}>
          Communication temps réel active entre appareils via PeerJS.
        </Text>
      </View>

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
          <Text style={styles.emptyState}>Aucun message pour le moment</Text>
        ) : (
          p2pMessages.map((message: P2PMessage) => {
            const isMine = message.sender === myPeerId;
            return (
              <View
                key={message.id}
                style={[styles.messageBubble, isMine ? styles.myMessage : styles.theirMessage]}
              >
                <Text style={styles.messageSender}>{isMine ? currentUserName : message.sender}</Text>
                <Text style={styles.messageText}>{message.content}</Text>
                <Text style={styles.messageTime}>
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

      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          placeholder="Écrire un message..."
          placeholderTextColor="#9ca3af"
          value={draft}
          onChangeText={setDraft}
          multiline
        />
        <TouchableOpacity style={styles.sendButton} onPress={handleSend}>
          <Text style={styles.sendButtonText}>Envoyer</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    paddingTop: 48,
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backButton: {
    color: '#2563eb',
    fontSize: 16,
    fontWeight: '600',
  },
  headerInfo: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  subtitle: {
    marginTop: 2,
    fontSize: 12,
    color: '#6b7280',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
  },
  peerBanner: {
    margin: 16,
    marginBottom: 0,
    padding: 12,
    backgroundColor: '#eff6ff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  peerBannerText: {
    fontSize: 13,
    color: '#1d4ed8',
    lineHeight: 18,
  },
  errorBox: {
    marginHorizontal: 16,
    marginTop: 10,
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#fee2e2',
  },
  errorText: {
    color: '#b91c1c',
    fontSize: 12,
  },
  messagesList: {
    flex: 1,
  },
  messagesContent: {
    padding: 16,
    gap: 10,
  },
  emptyState: {
    textAlign: 'center',
    color: '#6b7280',
    paddingVertical: 24,
  },
  messageBubble: {
    maxWidth: '85%',
    borderRadius: 16,
    padding: 12,
  },
  myMessage: {
    alignSelf: 'flex-end',
    backgroundColor: '#2563eb',
  },
  theirMessage: {
    alignSelf: 'flex-start',
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  messageSender: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748b',
    marginBottom: 4,
  },
  messageText: {
    fontSize: 15,
    color: '#111827',
  },
  messageTime: {
    marginTop: 6,
    fontSize: 10,
    color: '#64748b',
    alignSelf: 'flex-end',
  },
  inputBar: {
    padding: 12,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  input: {
    minHeight: 48,
    maxHeight: 120,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#111827',
    marginBottom: 10,
  },
  sendButton: {
    backgroundColor: '#2563eb',
    borderRadius: 12,
    alignItems: 'center',
    paddingVertical: 12,
  },
  sendButtonText: {
    color: 'white',
    fontSize: 15,
    fontWeight: '700',
  },
});
