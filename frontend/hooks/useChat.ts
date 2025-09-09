'use client';

import { useState, useCallback, useEffect } from 'react';
import { Message } from '@/lib/types';

export interface UseChatOptions {
  initialMessages?: Message[];
  onResponse?: (response: Response) => void;
  onFinish?: (message: Message) => void;
  onError?: (error: Error) => void;
  userId?: string | null;
  model?: string;
}

export interface UseChatReturn {
  messages: Message[];
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
  input: string;
  setInput: React.Dispatch<React.SetStateAction<string>>;
  sendMessage: () => Promise<void>;
  isLoading: boolean;
}

export function useChat(options: UseChatOptions = {}): UseChatReturn {
  const [messages, setMessages] = useState<Message[]>(options.initialMessages || []);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (options.userId) {
      try {
        const storedMessages = localStorage.getItem(`chatHistory_${options.userId}`);
        if (storedMessages) {
          const parsedMessages = JSON.parse(storedMessages);
          // Убедимся, что timestamp снова станет объектом Date
          setMessages(parsedMessages.map((msg: any) => ({
            ...msg,
            timestamp: new Date(msg.timestamp),
          })));
        }
      } catch (error) {
        console.error("Failed to load chat history from localStorage", error);
        // В случае ошибки можно очистить некорректные данные
        localStorage.removeItem(`chatHistory_${options.userId}`);
      }
    }
  }, [options.userId]);

  useEffect(() => {
    if (options.userId && messages.length > 0) {
      localStorage.setItem(`chatHistory_${options.userId}`, JSON.stringify(messages));
    }
  }, [messages, options.userId]);

  const sendMessage = useCallback(async () => {
    if (!input.trim() || !options.userId || !options.model) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date(),
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMessage.content,
          history: messages.slice(-10),
          model: options.model,
          userId: options.userId,
        }),
      });

      if (!response.body) {
        throw new Error('Response body is null');
      }
      
      if (options.onResponse) {
        options.onResponse(response);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let assistantMessage: Message | null = null;
      let fullResponse = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        fullResponse += chunk;

        if (!assistantMessage) {
          assistantMessage = {
            id: (Date.now() + 1).toString(),
            role: 'assistant',
            content: fullResponse,
            timestamp: new Date(),
            isStreaming: true,
          };
          setMessages(prev => [...prev, assistantMessage!]);
        } else {
          setMessages(prev =>
            prev.map(msg =>
              msg.id === assistantMessage!.id
                ? { ...msg, content: fullResponse }
                : msg
            )
          );
        }
      }

      if (assistantMessage) {
        const finalMessage = { ...assistantMessage, isStreaming: false };
        setMessages(prev =>
          prev.map(msg =>
            msg.id === assistantMessage!.id ? finalMessage : msg
          )
        );
        if (options.onFinish) {
          options.onFinish(finalMessage);
        }
      }

    } catch (error) {
      console.error('Chat API error:', error);
      if (options.onError) {
        options.onError(error instanceof Error ? error : new Error('Unknown error'));
      }
    } finally {
      setIsLoading(false);
    }
  }, [input, messages, options]);

  return {
    messages,
    setMessages,
    input,
    setInput,
    sendMessage,
    isLoading,
  };
}
