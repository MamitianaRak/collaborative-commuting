import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { messageSchema, type MessageInput } from '../zod-schemas/message.schemas';
import ControlledInput from '../../../shared/components/ControlledInput';
import Button from '../../../shared/components/Button';

interface ChatInputProps {
  onSend: (content: string) => void;
  isLoading?: boolean;
}

export function ChatInput({ onSend, isLoading = false }: ChatInputProps) {
  const { control, handleSubmit, reset } = useForm<MessageInput>({
    resolver: zodResolver(messageSchema),
    defaultValues: { content: '' },
  });

  const onSubmit = (data: MessageInput) => {
    onSend(data.content);
    reset();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex gap-2 p-4 border-t border-gray-200">
      <ControlledInput
        control={control}
        name="content"
        placeholder="Type a message..."
        className="flex-1"
      />
      <Button type="submit" disabled={isLoading} size="sm">
        {isLoading ? 'Sending...' : 'Send'}
      </Button>
    </form>
  );
}
