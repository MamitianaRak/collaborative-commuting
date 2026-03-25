import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';

interface ChatMessageProps {
  content: string;
  isOwn: boolean;
  timestamp: string;
  senderName?: string;
}

export function ChatMessage({ content, isOwn, timestamp, senderName }: ChatMessageProps) {
  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-3`}>
      <div
        className={`max-w-xs px-4 py-2 rounded-lg ${
          isOwn ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-900'
        }`}
      >
        {!isOwn && senderName && <p className="text-xs font-semibold mb-1 opacity-75">{senderName}</p>}
        <p className="text-sm">{content}</p>
        <p className="text-xs mt-1 opacity-70">
          {formatDistanceToNow(new Date(timestamp), { addSuffix: true, locale: fr })}
        </p>
      </div>
    </div>
  );
}
