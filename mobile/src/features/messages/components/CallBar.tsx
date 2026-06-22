import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Mic, MicOff, Phone, PhoneIncoming, PhoneOff } from 'lucide-react-native';
import { colors } from '../../../shared/theme';
import type { CallStatus } from '../hooks/usePeerCall';

interface CallBarProps {
  callStatus: CallStatus;
  incomingCallerId: string | null;
  remotePeerId: string;
  callDuration: number;
  isMuted: boolean;
  error: string | null;
  onStartCall: () => void;
  onAnswerCall: () => void;
  onRejectCall: () => void;
  onEndCall: () => void;
  onToggleMute: () => void;
}

const formatDuration = (seconds: number) => {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, '0');
  const secs = (seconds % 60).toString().padStart(2, '0');
  return `${minutes}:${secs}`;
};

export const CallBar: React.FC<CallBarProps> = ({
  callStatus,
  incomingCallerId,
  remotePeerId,
  callDuration,
  isMuted,
  error,
  onStartCall,
  onAnswerCall,
  onRejectCall,
  onEndCall,
  onToggleMute,
}) => {
  return (
    <View style={styles.container}>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      {callStatus === 'idle' && (
        <TouchableOpacity
          style={styles.row}
          onPress={onStartCall}
          disabled={!remotePeerId}
        >
          <Phone size={16} color={remotePeerId ? colors.success : colors.gray[400]} />
          <Text style={[styles.callText, !remotePeerId && styles.disabledText]}>Appel vocal</Text>
        </TouchableOpacity>
      )}

      {callStatus === 'calling' && (
        <View style={[styles.row, styles.between]}>
          <Text style={styles.statusText}>Appel en cours...</Text>
          <TouchableOpacity style={[styles.pill, styles.pillDanger]} onPress={onEndCall}>
            <PhoneOff size={14} color={colors.white} />
            <Text style={styles.pillText}>Annuler</Text>
          </TouchableOpacity>
        </View>
      )}

      {callStatus === 'incoming' && (
        <View style={[styles.row, styles.between]}>
          <View style={styles.row}>
            <PhoneIncoming size={16} color={colors.success} />
            <Text style={styles.statusText}>
              Appel entrant de {incomingCallerId?.slice(0, 12)}...
            </Text>
          </View>
          <View style={styles.row}>
            <TouchableOpacity style={[styles.pill, styles.pillSuccess]} onPress={onAnswerCall}>
              <Phone size={14} color={colors.white} />
              <Text style={styles.pillText}>Répondre</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.pill, styles.pillDanger]} onPress={onRejectCall}>
              <PhoneOff size={14} color={colors.white} />
              <Text style={styles.pillText}>Refuser</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {callStatus === 'in-call' && (
        <View style={[styles.row, styles.between]}>
          <View style={styles.row}>
            <Phone size={16} color={colors.success} />
            <Text style={styles.statusText}>En appel - {formatDuration(callDuration)}</Text>
          </View>
          <View style={styles.row}>
            <TouchableOpacity style={[styles.pill, styles.pillNeutral]} onPress={onToggleMute}>
              {isMuted ? (
                <MicOff size={14} color={colors.gray[700]} />
              ) : (
                <Mic size={14} color={colors.gray[700]} />
              )}
              <Text style={styles.pillTextNeutral}>{isMuted ? 'Activer micro' : 'Couper micro'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.pill, styles.pillDanger]} onPress={onEndCall}>
              <PhoneOff size={14} color={colors.white} />
              <Text style={styles.pillText}>Raccrocher</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[200],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  between: {
    justifyContent: 'space-between',
  },
  callText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.success,
  },
  disabledText: {
    color: colors.gray[400],
  },
  statusText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.gray[700],
  },
  errorText: {
    fontSize: 12,
    color: colors.danger,
    marginBottom: 6,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
  },
  pillSuccess: {
    backgroundColor: colors.success,
  },
  pillDanger: {
    backgroundColor: colors.danger,
  },
  pillNeutral: {
    backgroundColor: colors.gray[100],
  },
  pillText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.white,
  },
  pillTextNeutral: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.gray[700],
  },
});
