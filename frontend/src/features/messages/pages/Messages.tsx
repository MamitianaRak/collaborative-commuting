import { useEffect, useState } from 'react';
import { ChatBox, CallBar } from '../components';
import { usePeer, useP2PConnection, usePeerCall, type P2PMessage } from '../hooks';
import { useAuth } from '../../auth';

import { messageService } from '../services/message.service';
export function MessagesPage() {
  const { user } = useAuth();
  const userId = user?._id || 'anonymous';

  // Peer initialization
  const { peer, peerId, connected, error: peerError } = usePeer({ userId });

  // State for P2P chat
  const [remotePeerId, setRemotePeerId] = useState('');
  const [showPeerIdInput, setShowPeerIdInput] = useState(false);
  const [p2pMessages, setP2pMessages] = useState<P2PMessage[]>([]);

  // P2P connection hook
  const { messages: incomingMessages, sendMessage: sendP2PMessage } = useP2PConnection({
    peer,
    myPeerId: peerId,
    remotePeerId,
  });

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

  // Sync incoming P2P messages
  useEffect(() => {
    setP2pMessages((prev) => {
      const newMessages = incomingMessages.filter(
        (msg) => !prev.find((m) => m.id === msg.id)
      );
      return [...prev, ...newMessages];
    });
  }, [incomingMessages]);

  const handleSendMessage = async (content: string) => {
    if (remotePeerId) {
      sendP2PMessage(content);
      // Persist message to backend (MongoDB fallback)
      const isMongoObjectId = /^[a-f0-9]{24}$/i.test(remotePeerId);
      if (isMongoObjectId) {
        try {
          await messageService.sendMessage(remotePeerId, content);
        } catch (error) {
          console.error('Failed to persist message to backend:', error);
          // Continue anyway - P2P message was sent
        }
      }
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 h-screen bg-white">
      {/* Sidebar - P2P Connection Info */}
      <div className="md:col-span-1 border-r border-gray-200 overflow-y-auto flex flex-col">
        {/* Peer Connection Status */}
        <div className="p-4 border-b border-gray-200 bg-blue-50">
          <h1 className="text-xl font-bold mb-2">P2P Messages</h1>
          <div className="text-sm">
            <div className="flex items-center gap-2 mb-2">
              <div
                className={`w-2 h-2 rounded-full ${
                  connected ? 'bg-green-500' : 'bg-red-500'
                }`}
              />
              <span className={connected ? 'text-green-700' : 'text-red-700'}>
                {connected ? 'Connected' : 'Disconnected'}
              </span>
            </div>
            <div className="bg-white p-2 rounded border border-gray-200">
              <p className="text-xs text-gray-600">Your Peer ID:</p>
              <p className="text-xs font-mono text-gray-900 break-all">{peerId || 'Loading...'}</p>
            </div>
          </div>
          {peerError && (
            <div className="mt-2 p-2 bg-red-100 text-red-700 text-xs rounded">
              {peerError}
            </div>
          )}
        </div>

        {/* P2P Connection Input */}
        <div className="p-4 border-b border-gray-200">
          {showPeerIdInput ? (
            <div className="space-y-2">
              <input
                type="text"
                placeholder="Paste remote Peer ID..."
                value={remotePeerId}
                onChange={(e) => setRemotePeerId(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                onClick={() => setShowPeerIdInput(false)}
                className="w-full px-3 py-2 text-sm bg-blue-500 text-white rounded-lg hover:bg-blue-600"
              >
                Connect
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowPeerIdInput(true)}
              className="w-full px-3 py-2 text-sm border border-blue-500 text-blue-500 rounded-lg hover:bg-blue-50"
            >
              {remotePeerId ? `Connected to ${remotePeerId.slice(0, 8)}...` : 'Connect P2P'}
            </button>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 flex flex-col items-center justify-center p-4 text-gray-500 text-sm text-center">
          <p className="mb-2">Share your Peer ID with someone to start chatting</p>
          {peerId && (
            <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200 w-full">
              <p className="text-xs text-gray-600 mb-2">Your ID:</p>
              <code className="text-xs bg-white p-2 block rounded border border-gray-200 break-all">
                {peerId}
              </code>
            </div>
          )}
        </div>
      </div>

      {/* Chat View - Using ChatBox Component */}
      <div className="hidden md:flex md:col-span-2 h-screen w-full flex-col">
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
          <ChatBox
            remotePeerId={remotePeerId}
            messages={p2pMessages}
            onSendMessage={handleSendMessage}
            connected={connected}
            myPeerId={peerId}
          />
        </div>
      </div>
    </div>
  );
}
