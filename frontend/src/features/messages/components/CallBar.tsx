import { useEffect, useRef } from 'react';
import { Mic, MicOff, Phone, PhoneIncoming, PhoneOff } from 'lucide-react';
import type { CallStatus } from '../hooks/usePeerCall';

interface CallBarProps {
  callStatus: CallStatus;
  incomingCallerId: string | null;
  remotePeerId: string;
  callDuration: number;
  isMuted: boolean;
  remoteStream: MediaStream | null;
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

export function CallBar({
  callStatus,
  incomingCallerId,
  remotePeerId,
  callDuration,
  isMuted,
  remoteStream,
  error,
  onStartCall,
  onAnswerCall,
  onRejectCall,
  onEndCall,
  onToggleMute,
}: CallBarProps) {
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  return (
    <div className="border-b border-gray-200 bg-white px-4 py-3">
      <audio ref={audioRef} autoPlay />

      {error && <p className="mb-2 text-xs text-red-600">{error}</p>}

      {callStatus === 'idle' && (
        <button
          type="button"
          onClick={onStartCall}
          disabled={!remotePeerId}
          className="flex items-center gap-2 text-sm font-medium text-green-600 hover:text-green-700 disabled:text-gray-400 disabled:cursor-not-allowed"
        >
          <Phone size={16} />
          Appel vocal
        </button>
      )}

      {callStatus === 'calling' && (
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-600">Appel en cours...</span>
          <button
            type="button"
            onClick={onEndCall}
            className="flex items-center gap-2 rounded-full bg-red-500 px-3 py-1 text-sm text-white hover:bg-red-600"
          >
            <PhoneOff size={16} />
            Annuler
          </button>
        </div>
      )}

      {callStatus === 'incoming' && (
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-sm text-gray-700">
            <PhoneIncoming size={16} className="text-green-600" />
            Appel entrant de {incomingCallerId?.slice(0, 12)}...
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onAnswerCall}
              className="flex items-center gap-2 rounded-full bg-green-500 px-3 py-1 text-sm text-white hover:bg-green-600"
            >
              <Phone size={16} />
              Répondre
            </button>
            <button
              type="button"
              onClick={onRejectCall}
              className="flex items-center gap-2 rounded-full bg-red-500 px-3 py-1 text-sm text-white hover:bg-red-600"
            >
              <PhoneOff size={16} />
              Refuser
            </button>
          </div>
        </div>
      )}

      {callStatus === 'in-call' && (
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-sm text-gray-700">
            <Phone size={16} className="text-green-600" />
            En appel - {formatDuration(callDuration)}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onToggleMute}
              className="flex items-center gap-2 rounded-full bg-gray-100 px-3 py-1 text-sm text-gray-700 hover:bg-gray-200"
            >
              {isMuted ? <MicOff size={16} /> : <Mic size={16} />}
              {isMuted ? 'Activer micro' : 'Couper micro'}
            </button>
            <button
              type="button"
              onClick={onEndCall}
              className="flex items-center gap-2 rounded-full bg-red-500 px-3 py-1 text-sm text-white hover:bg-red-600"
            >
              <PhoneOff size={16} />
              Raccrocher
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
