import { useState, useRef, KeyboardEvent } from 'react';

interface ChatInputProps {
  onSend: (content: string) => void;
  isLoading?: boolean;
  disabled?: boolean;
}

export function ChatInput({ onSend, isLoading = false, disabled = false }: ChatInputProps) {
  const [value, setValue] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const canSend = value.trim().length > 0 && !isLoading && !disabled;

  const handleSend = () => {
    if (!canSend) return;
    onSend(value.trim());
    setValue('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInput = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  };

  return (
    <div className="flex items-end gap-2 px-4 py-3 bg-white border-t border-gray-100">
      <div className="flex-1 flex items-end bg-gray-100 rounded-2xl px-4 py-2.5 min-h-[44px]">
        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onInput={handleInput}
          disabled={disabled}
          placeholder={disabled ? 'Le trajet est terminé' : 'Écrire un message…'}
          className="flex-1 bg-transparent resize-none outline-none text-sm text-gray-900 placeholder-gray-400 leading-relaxed max-h-[120px] disabled:opacity-50"
          style={{ scrollbarWidth: 'none' }}
        />
      </div>
      <button
        onClick={handleSend}
        disabled={!canSend}
        className={`w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 transition-all duration-150 ${
          canSend
            ? 'bg-blue-500 hover:bg-blue-600 active:scale-95 shadow-sm'
            : 'bg-gray-200 cursor-not-allowed'
        }`}
      >
        {isLoading ? (
          <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
        ) : (
          <svg viewBox="0 0 24 24" fill="currentColor" className={`w-5 h-5 ${canSend ? 'text-white' : 'text-gray-400'}`}>
            <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
          </svg>
        )}
      </button>
    </div>
  );
}
