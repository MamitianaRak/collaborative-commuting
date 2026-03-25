import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';

interface ConversationItemProps {
  participantName: string;
  lastMessage?: string;
  unreadCount: number;
  timestamp?: string;
  onClick: () => void;
}

export function ConversationItem({
  participantName,
  lastMessage,
  unreadCount,
  timestamp,
  onClick,
}: ConversationItemProps) {
  return (
    <button
      onClick={onClick}
      className="w-full px-4 py-3 border-b border-gray-200 hover:bg-gray-50 transition text-left"
    >
      <div className="flex justify-between items-start gap-2">
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-gray-900 truncate">{participantName}</h3>
          <p className="text-sm text-gray-600 truncate">{lastMessage || 'No messages yet'}</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          {timestamp && (
            <span className="text-xs text-gray-500">
              {formatDistanceToNow(new Date(timestamp), { addSuffix: true, locale: fr })}
            </span>
          )}
          {unreadCount > 0 && (
            <span className="inline-flex items-center justify-center w-5 h-5 text-xs font-bold text-white bg-blue-500 rounded-full">
              {unreadCount}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}
