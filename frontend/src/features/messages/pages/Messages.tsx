import { useCallback, useEffect, useRef, useState } from 'react';
import type { DataConnection } from 'peerjs';
import { ChatBox, CallBar } from '../components';
import { useP2PConnection, usePeerCall } from '../hooks';
import { usePeerContext } from '../context/usePeerContext';
import { useAuth } from '../../auth';
import { messageService } from '../services/message.service';
import { messageStore } from '../services/message-store';
import type { PopulatedBooking } from '../../rides/types/ride.types';

interface BookingConversation {
  bookingId: string;
  rideId: string;
  departure: string;
  destination: string;
  date: string;
  partnerName: string;
  partnerId: string;
  peerId: string;
}

export function MessagesPage() {
  const { user } = useAuth();
  const userId = user?._id || 'anonymous';

  // Peer initialization (global context — active regardless of current page)
  const { peer, peerId, connected, error: peerError } = usePeerContext();

  // State for P2P chat
  const [remotePeerId, setRemotePeerId] = useState('');
  const [selectedConversation, setSelectedConversation] = useState<BookingConversation | null>(null);

  // State for live driver location and ride completion
  const [driverPosition, setDriverPosition] = useState<[number, number] | null>(null);
  const [rideCompleted, setRideCompleted] = useState(false);

  // Bookings conversations state
  const [bookings, setBookings] = useState<PopulatedBooking[]>([]);
  const [conversations, setConversations] = useState<BookingConversation[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [openingChat, setOpeningChat] = useState<string | null>(null);
  const [chatError, setChatError] = useState<string | null>(null);

  const handleLocationUpdate = useCallback((lat: number, lng: number) => {
    setDriverPosition([lat, lng]);
  }, []);

  const handleRideCompleted = useCallback(() => {
    setRideCompleted(true);
  }, []);

  // Ref updated synchronously each render — used by the global listener to find active conversation
  const currentRemotePeerIdRef = useRef<string>('');
  currentRemotePeerIdRef.current = remotePeerId;

  // Displayed messages — read from module-level store (keyed by remotePeerId, survives page remount)
  const [displayMessages, setDisplayMessages] = useState<ReturnType<typeof messageStore.get>>([]);

  // P2P connection hook (outgoing only — incoming handled by global listener below)
  const { sendMessage: sendP2PMessage, clearMessages } = useP2PConnection({
    peer,
    myPeerId: peerId,
    remotePeerId,
    onLocationUpdate: handleLocationUpdate,
    onRideCompleted: handleRideCompleted,
    // Called when data arrives on the outgoing connection (i.e. the remote replies
    // back through the same DataChannel we opened). The global peer.on('connection')
    // listener only fires for *incoming* connections, so without this callback the
    // reply would be swallowed in useP2PConnection's internal state and never reach
    // displayMessages / messageStore.
    onMessage: useCallback(
      (msg: import('../hooks/useP2PConnection').P2PMessage) => {
        messageStore.add(remotePeerId, msg);
        setDisplayMessages([...messageStore.get(remotePeerId)]);
      },
      [remotePeerId],
    ),
  });

  // Global incoming listener — active as long as MessagesPage is mounted.
  // Captures ALL messages from any sender, even when no specific chat is open.
  useEffect(() => {
    if (!peer || !peerId) return;

    const handleIncomingConnection = (conn: DataConnection) => {
      conn.on('data', (data: unknown) => {
        const payload = data as Record<string, unknown>;
        if (!payload || typeof payload.content !== 'string' || !payload.content.trim()) return;
        if (payload.type) return; // skip system messages (location, ride_completed)
        const senderPeerId: string = conn.peer;
        const msg = {
          id: typeof payload.id === 'string' ? payload.id : `msg-${senderPeerId}-${Date.now()}`,
          sender: senderPeerId,
          content: payload.content,
          timestamp: typeof payload.timestamp === 'string' ? payload.timestamp : new Date().toISOString(),
        };
        messageStore.add(senderPeerId, msg);
        if (currentRemotePeerIdRef.current === senderPeerId) {
          setDisplayMessages([...messageStore.get(senderPeerId)]);
        }
      });
    };

    peer.on('connection', handleIncomingConnection);
    return () => {
      if (typeof (peer as unknown as { off?: unknown }).off === 'function') {
        (peer as unknown as { off: (e: string, cb: unknown) => void }).off('connection', handleIncomingConnection);
      }
    };
  }, [peer, peerId]);

  // P2P voice call hook
  const {
    callStatus,
    incomingCallerId,
    isMuted,
    callDuration,
    remoteStream,
    error: callError,
    startCall,
    answerCall,
    rejectCall,
    endCall,
    toggleMute,
  } = usePeerCall({ peer, remotePeerId });

  // Load confirmed bookings on mount
  useEffect(() => {
    if (!userId || userId === 'anonymous') return;
    async function loadBookings() {
      setLoadingBookings(true);
      const result = await messageService.getMyBookings(userId);
      setBookings(result.filter((b) => b.status === 'confirmed'));
      setLoadingBookings(false);
    }
    loadBookings();
  }, [userId]);

  // When conversation changes: reset hook + load buffered messages from store (keyed by remotePeerId)
  useEffect(() => {
    clearMessages();
    setDriverPosition(null);
    setRideCompleted(false);
    setDisplayMessages(remotePeerId ? messageStore.get(remotePeerId) : []);
  }, [remotePeerId, clearMessages]);

  const handleSendMessage = async (content: string) => {
    if (!remotePeerId) return;
    sendP2PMessage(content);
    // Add sent message to store so it appears in display
    const sentMsg = {
      id: `msg-${peerId}-${Date.now()}`,
      sender: peerId,
      content,
      timestamp: new Date().toISOString(),
    };
    messageStore.add(remotePeerId, sentMsg);
    setDisplayMessages([...messageStore.get(remotePeerId)]);
    // Persist to backend
    const partnerId = selectedConversation?.partnerId;
    if (partnerId) {
      messageService.sendMessage(partnerId, content).catch((err) =>
        console.error('Failed to persist message:', err)
      );
    }
  };

  const handleOpenConversation = async (booking: PopulatedBooking) => {
    const rideId = booking.ride._id;
    setOpeningChat(booking._id);
    setChatError(null);

    try {
      // Step 1: check chat access and get partner ID
      const access = await messageService.getChatAccess(rideId);
      if (!access.allowed) {
        setChatError('Chat access not allowed for this ride.');
        setOpeningChat(null);
        return;
      }

      // Step 2: get partner's PeerJS peer ID
      const partnerPeerId = await messageService.getPeerByUserId(access.partnerId);

      const conv: BookingConversation = {
        bookingId: booking._id,
        rideId,
        departure: booking.ride.departure,
        destination: booking.ride.destination,
        date: booking.ride.date,
        partnerName: access.partnerName,
        partnerId: access.partnerId,
        peerId: partnerPeerId,
      };

      setConversations((prev) => {
        const exists = prev.find((c) => c.bookingId === booking._id);
        if (exists) return prev;
        return [...prev, conv];
      });

      setSelectedConversation(conv);
      setRemotePeerId(partnerPeerId);
    } catch (error) {
      console.error('Failed to open chat:', error);
      setChatError('Unable to open chat. Please try again.');
    } finally {
      setOpeningChat(null);
    }
  };

  const handleSelectConversation = (conv: BookingConversation) => {
    setSelectedConversation(conv);
    setRemotePeerId(conv.peerId);
    setChatError(null);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 h-screen bg-white">
      {/* Sidebar - Booking Conversations */}
      <div className="md:col-span-1 border-r border-gray-200 overflow-y-auto flex flex-col">
        {/* Peer Connection Status */}
        <div className="p-4 border-b border-gray-200 bg-blue-50">
          <h1 className="text-xl font-bold mb-2">Messages</h1>
          <div className="text-sm">
            <div className="flex items-center gap-2">
              <div
                className={`w-2 h-2 rounded-full ${
                  connected ? 'bg-green-500' : 'bg-red-500'
                }`}
              />
              <span className={connected ? 'text-green-700' : 'text-red-700'}>
                {connected ? 'Connecté' : 'Déconnecté'}
              </span>
            </div>
          </div>
          {peerError && (
            <div className="mt-2 p-2 bg-red-100 text-red-700 text-xs rounded">
              {peerError}
            </div>
          )}
        </div>

        {/* Chat error banner */}
        {chatError && (
          <div className="p-3 bg-red-50 border-b border-red-200 text-red-700 text-sm">
            {chatError}
          </div>
        )}

        {/* Already-opened conversations */}
        {conversations.length > 0 && (
          <div className="border-b border-gray-200">
            <p className="px-4 pt-3 pb-1 text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Conversations actives
            </p>
            {conversations.map((conv) => (
              <button
                key={conv.bookingId}
                onClick={() => handleSelectConversation(conv)}
                className={`w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-b-0 ${
                  selectedConversation?.bookingId === conv.bookingId ? 'bg-blue-50' : ''
                }`}
              >
                <p className="font-medium text-sm text-gray-900">{conv.partnerName}</p>
                <p className="text-xs text-gray-500 truncate">
                  {conv.departure} → {conv.destination}
                </p>
              </button>
            ))}
          </div>
        )}

        {/* Confirmed bookings list */}
        <div className="flex-1 overflow-y-auto">
          <p className="px-4 pt-3 pb-1 text-xs font-semibold text-gray-500 uppercase tracking-wide">
            Vos trajets confirmés
          </p>
          {loadingBookings ? (
            <div className="p-4 text-center text-gray-400 text-sm">Chargement...</div>
          ) : bookings.length === 0 ? (
            <div className="p-4 text-center text-gray-400 text-sm">
              Aucune réservation confirmée. Réservez un trajet pour commencer à discuter.
            </div>
          ) : (
            bookings.map((booking) => (
              <div
                key={booking._id}
                className="px-4 py-3 border-b border-gray-100 last:border-b-0"
              >
                <p className="font-medium text-sm text-gray-900 truncate">
                  {booking.ride.departure} → {booking.ride.destination}
                </p>
                <p className="text-xs text-gray-500 mb-2">
                  {new Date(booking.ride.date).toLocaleDateString()} · {booking.seats} seat(s)
                </p>
                <button
                  onClick={() => handleOpenConversation(booking)}
                  disabled={openingChat === booking._id}
                  className="text-xs px-3 py-1 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {openingChat === booking._id ? 'Connexion...' : 'Ouvrir le chat'}
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Chat View */}
      <div className="hidden md:flex md:col-span-2 h-screen w-full flex-col">
        {selectedConversation && (
          <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
            <p className="font-semibold text-gray-900">{selectedConversation.partnerName}</p>
            <p className="text-xs text-gray-500">
              {selectedConversation.departure} → {selectedConversation.destination} ·{' '}
              {new Date(selectedConversation.date).toLocaleDateString()}
            </p>
          </div>
        )}
        <CallBar
          callStatus={callStatus}
          incomingCallerId={incomingCallerId}
          remotePeerId={remotePeerId}
          callDuration={callDuration}
          isMuted={isMuted}
          remoteStream={remoteStream}
          error={callError}
          onStartCall={startCall}
          onAnswerCall={answerCall}
          onRejectCall={rejectCall}
          onEndCall={endCall}
          onToggleMute={toggleMute}
        />
        <div className="flex-1 min-h-0">
          {remotePeerId ? (
            <ChatBox
              remotePeerId={remotePeerId}
              messages={displayMessages}
              onSendMessage={handleSendMessage}
              connected={connected}
              myPeerId={peerId}
              driverPosition={driverPosition}
              rideCompleted={rideCompleted}
              partnerName={selectedConversation?.partnerName}
            />
          ) : (
            <div className="flex items-center justify-center h-full text-gray-400 text-sm">
              Sélectionnez un trajet confirmé pour commencer à discuter
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
