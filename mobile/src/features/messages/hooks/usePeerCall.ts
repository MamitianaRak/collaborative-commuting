import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, PermissionsAndroid } from 'react-native';
import type Peer from 'peerjs';
import type { MediaConnection } from 'peerjs';
import { mediaDevices, MediaStream } from 'react-native-webrtc';

export type CallStatus = 'idle' | 'calling' | 'incoming' | 'in-call';

interface UsePeerCallOptions {
  peer: Peer | null;
  remotePeerId: string;
}

const requestMicrophonePermission = async (): Promise<boolean> => {
  if (Platform.OS !== 'android') {
    return true;
  }

  const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
  return granted === PermissionsAndroid.RESULTS.GRANTED;
};

export function usePeerCall({ peer, remotePeerId }: UsePeerCallOptions) {
  const [callStatus, setCallStatus] = useState<CallStatus>('idle');
  const [incomingCallerId, setIncomingCallerId] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const connectionRef = useRef<MediaConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const durationIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const callStatusRef = useRef<CallStatus>('idle');
  callStatusRef.current = callStatus;

  const cleanup = useCallback(() => {
    connectionRef.current?.close();
    connectionRef.current = null;

    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    localStreamRef.current = null;

    if (durationIntervalRef.current) {
      clearInterval(durationIntervalRef.current);
      durationIntervalRef.current = null;
    }

    setCallDuration(0);
    setIsMuted(false);
    setIncomingCallerId(null);
    setCallStatus('idle');
  }, []);

  const attachConnection = useCallback(
    (connection: MediaConnection) => {
      connectionRef.current = connection;

      // Audio-only remote tracks play automatically through the device's
      // audio output once the connection is active; no RTCView is needed.
      connection.on('stream', () => {
        setCallStatus('in-call');
        durationIntervalRef.current = setInterval(() => {
          setCallDuration((prev) => prev + 1);
        }, 1000);
      });

      connection.on('close', cleanup);

      connection.on('error', (err) => {
        setError(`Erreur d'appel : ${err.message || 'inconnue'}`);
        cleanup();
      });
    },
    [cleanup],
  );

  const startCall = useCallback(async () => {
    if (!peer || !remotePeerId) {
      setError('Non connecté au serveur Peer');
      return;
    }

    try {
      setError(null);
      const hasPermission = await requestMicrophonePermission();
      if (!hasPermission) {
        setError('Permission microphone refusée');
        return;
      }

      const stream = await mediaDevices.getUserMedia({ audio: true });
      localStreamRef.current = stream;
      setCallStatus('calling');
      attachConnection(peer.call(remotePeerId, stream as unknown as globalThis.MediaStream));
    } catch {
      setError("Impossible d'accéder au microphone");
      setCallStatus('idle');
    }
  }, [peer, remotePeerId, attachConnection]);

  const answerCall = useCallback(async () => {
    const connection = connectionRef.current;
    if (!connection) return;

    try {
      setError(null);
      const hasPermission = await requestMicrophonePermission();
      if (!hasPermission) {
        setError('Permission microphone refusée');
        connection.close();
        cleanup();
        return;
      }

      const stream = await mediaDevices.getUserMedia({ audio: true });
      localStreamRef.current = stream;
      connection.answer(stream as unknown as globalThis.MediaStream);
    } catch {
      setError("Impossible d'accéder au microphone");
      connection.close();
      cleanup();
    }
  }, [cleanup]);

  const rejectCall = useCallback(() => {
    cleanup();
  }, [cleanup]);

  const endCall = useCallback(() => {
    cleanup();
  }, [cleanup]);

  const toggleMute = useCallback(() => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setIsMuted(!track.enabled);
  }, []);

  // Incoming calls
  useEffect(() => {
    if (!peer) return;

    const onIncomingCall = (connection: MediaConnection) => {
      if (connectionRef.current) {
        // Already in/handling a call: reject any other incoming call
        connection.close();
        return;
      }

      setIncomingCallerId(connection.peer);
      setCallStatus('incoming');
      attachConnection(connection);
    };

    peer.on('call', onIncomingCall);

    return () => {
      peer.off('call', onIncomingCall);
    };
  }, [peer, attachConnection]);

  // A "peer-unavailable" error is emitted on the Peer (not the connection)
  // when the callee can't be reached, so an outgoing call would otherwise
  // hang forever in the "calling" state.
  useEffect(() => {
    if (!peer) return;

    const onPeerError = () => {
      if (callStatusRef.current === 'calling') {
        setError("L'appel n'a pas pu être établi");
        cleanup();
      }
    };

    peer.on('error', onPeerError);

    return () => {
      peer.off('error', onPeerError);
    };
  }, [peer, cleanup]);

  useEffect(() => cleanup, [cleanup]);

  return {
    callStatus,
    incomingCallerId,
    isMuted,
    callDuration,
    error,
    startCall,
    answerCall,
    rejectCall,
    endCall,
    toggleMute,
  };
}
