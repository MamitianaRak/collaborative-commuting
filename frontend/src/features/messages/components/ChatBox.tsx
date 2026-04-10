import { ChatMessage, ChatInput } from './index';
import type { P2PMessage } from '../hooks';
import './ChatBox.css';

interface ChatBoxProps {
  remotePeerId: string;
  messages: P2PMessage[];
  onSendMessage: (content: string) => void;
  connected: boolean;
  myPeerId: string;
  isLoading?: boolean;
}

export function ChatBox({
  remotePeerId,
  messages,
  onSendMessage,
  connected,
  myPeerId,
  isLoading = false,
}: ChatBoxProps) {
  if (!remotePeerId || !connected) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-500 p-4">
        <div className="text-center">
          <p className="mb-4">
            {!connected ? 'Connecting to Peer Server...' : 'Enter a Peer ID to start chatting'}
          </p>
          {myPeerId && !remotePeerId && (
            <div className="mt-4 p-4 bg-blue-50 rounded-lg">
              <p className="text-sm text-gray-600 mb-2">Share your Peer ID with someone:</p>
              <code className="text-xs bg-white p-2 block rounded border border-gray-200">
                {myPeerId}
              </code>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col bg-gray-50 h-full w-full">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 bg-white">
        <h2 className="text-lg font-semibold">P2P Chat</h2>
        <p className="text-sm text-gray-500">Connected to {remotePeerId.slice(0, 12)}...</p>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2 messages-scrollbar">
        {messages.length === 0 ? (
          <div className="text-center text-gray-500 py-12">
            <p>No messages yet</p>
            <p className="text-sm">Start typing to begin the conversation</p>
          </div>
        ) : (
          messages.map((msg) => (
            <ChatMessage
              key={msg.id}
              content={msg.content}
              isOwn={msg.sender === myPeerId}
              timestamp={msg.timestamp}
              senderName={msg.sender === myPeerId ? 'You' : 'Peer'}
            />
          ))
        )}
      </div>

      {/* Input Area */}
      <ChatInput onSend={onSendMessage} isLoading={isLoading} />
    </div>
  );
}
