import { useEffect, useState } from 'react';
import { ConversationItem, ChatMessage, ChatInput } from '../components';
import { usePeer, useP2PConnection, type P2PMessage } from '../hooks';
import { useAuth } from '../../auth';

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

  // Sync incoming P2P messages
  useEffect(() => {
    setP2pMessages((prev) => {
      const newMessages = incomingMessages.filter(
        (msg) => !prev.find((m) => m.id === msg.id)
      );
      return [...prev, ...newMessages];
    });
  }, [incomingMessages]);

  const handleSendMessage = (content: string) => {
    if (remotePeerId) {
      sendP2PMessage(content);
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

      {/* Chat View - P2P Messages */}
      <div className="hidden md:flex md:col-span-2 flex-col bg-gray-50">
        {remotePeerId && connected ? (
          <>
            {/* Header */}
            <div className="p-4 border-b border-gray-200 bg-white">
              <h2 className="text-lg font-semibold">P2P Chat</h2>
              <p className="text-sm text-gray-500">Direct connection to {remotePeerId.slice(0, 12)}...</p>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {p2pMessages.length === 0 ? (
                <div className="text-center text-gray-500 py-12">
                  <p>No messages yet</p>
                  <p className="text-sm">Start typing to begin the conversation</p>
                </div>
              ) : (
                p2pMessages.map((msg) => (
                  <ChatMessage
                    key={msg.id}
                    content={msg.content}
                    isOwn={msg.sender === peerId}
                    timestamp={msg.timestamp}
                    senderName={msg.sender === peerId ? 'You' : 'Peer'}
                  />
                ))
              )}
            </div>

            {/* Input */}
            <ChatInput onSend={handleSendMessage} />
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-gray-500 p-4">
            <div className="text-center">
              <p className="mb-4">
                {!connected
                  ? 'Connecting to Peer Server...'
                  : 'Enter a Peer ID to start chatting'}
              </p>
              {peerId && !remotePeerId && (
                <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                  <p className="text-sm text-gray-600 mb-2">Share your Peer ID with someone:</p>
                  <code className="text-xs bg-white p-2 block rounded border border-gray-200">
                    {peerId}
                  </code>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
