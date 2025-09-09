'use client';

import React, { useState, useRef, useEffect, KeyboardEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Send, 
  Bot, 
  User, 
  Copy, 
  RotateCcw, 
  ThumbsUp, 
  ThumbsDown,
  MessageSquare,
  Search,
  Plus,
  Settings,
  Loader2,
  CheckCircle2
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { ModelSelector } from './model-selector';
import { useChat } from "@/hooks/useChat";
import { v4 as uuidv4 } from 'uuid';
import { Message } from '@/lib/types';

export default function NewApp() {
  const [userId, setUserId] = useState<string | null>(null);
  const [currentModel, setCurrentModel] = useState<string>('claude-3-opus-20240229');
  
  useEffect(() => {
    const storedUserId = localStorage.getItem('userId');
    if (storedUserId) {
      setUserId(storedUserId);
    } else {
      const newUserId = uuidv4();
      localStorage.setItem('userId', newUserId);
      setUserId(newUserId);
    }
  }, []);

  const { messages, input, setInput, sendMessage, isLoading } = useChat({
    userId: userId,
    model: currentModel,
  });
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
      inputRef.current.style.height = `${inputRef.current.scrollHeight}px`;
    }
  }, [input]);

  const copyMessage = (content: string, id: string) => {
    navigator.clipboard.writeText(content);
    setCopiedMessageId(id);
    setTimeout(() => setCopiedMessageId(null), 2000);
  };

  const handleSendMessage = () => {
    if (input.trim()) {
      sendMessage();
    }
  };

  const handleKeyPress = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="flex flex-col h-screen bg-background text-foreground">
      <header className="flex items-center justify-between p-4 border-b">
        <div className="flex items-center space-x-2">
          <Button 
            size="sm" 
            variant="ghost"
            onClick={() => alert('hi')}
          >
            <Plus className="w-5 h-5" />
          </Button>
        </div>
  
        <div className="text-center">
          <ModelSelector
            currentModel={currentModel}
            setCurrentModel={setCurrentModel}
          />
        </div>
        <Button size="sm" onClick={() => alert('hi')}>
          <Settings className="w-5 h-5" />
        </Button>
      </header>

      <div className="flex-1 overflow-y-auto">
      <div className="py-6 px-4 space-y-4">
          <div className="grid grid-cols-[auto_1fr_auto] items-center gap-2">
            <div className="grid grid-flow-col gap-2">
              <div className="text-sm text-muted-foreground">
                <span style={{
                  backgroundColor: 'var(--chat-ai-user)',
                  marginInline: 2,
                  marginRight: 4,
                  opacity:.6
                }}>  0:00 веч.  </span>
              </div>
              <div className="text-sm text-muted-foreground">
                Window 1 • Плоскость учёта
              </div>
              <div className="grid grid-flow-col gap-1">
                MIN 
                <div className="w-2 h-4 bg-muted border-b border-border" />
                MAX 
              </div>
            </div>
            <div className="flex-1 text-right">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => alert('hi')}
                className="h-7 px-1 text-muted-foreground hover:text-text-primary hover:bg-chat-surface-hover rounded-lg"
              >
                <Copy className="w-3 h-3" />
              </Button>
            </div>
            <div className="ml-4">
              <div className="w-2 h-2 rounded-full bg-muted"></div>
            </div>
          </div>

          <div className="text-xs text-muted-foreground">
            [<span className="text-amber-foreground">ИНФО</span>] Планета, не защищённая "Ордой Ковенов"
          </div>

          <div className="flex-1 space-y-6">
            <div className="space-y-4">
              <div className="flex flex-col space-y-7">
                <AnimatePresence>
                  {messages.map((message) => (
                    <motion.div
                      key={message.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      className={`flex gap-4 ${message.role === 'user' ? 'flex-row-reverse' : ''}`}
                    >
                      {/* Аватар */}
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                        message.role === 'user' 
                          ? 'bg-brand-blue' 
                          : 'bg-chat-surface-elevated'
                      }`}>
                        {message.role === 'user' ? (
                          <User className="w-4 h-4 text-white" />
                        ) : (
                          <Bot className="w-4 h-4 text-text-primary" />
                        )}
                      </div>

                      {/* Контент сообщения */}
                      <div className="flex-1 min-w-0">
                        <div className={`${message.role === 'user' ? 'text-right' : ''}`}>
                          <div className="text-xs text-text-tertiary mb-2">
                            {message.role === 'user' ? 'Вы' : (message.model || 'AI')}
                          </div>
                        </div>

                        <div className={`${
                          message.role === 'user'
                            ? 'bg-brand-blue text-white ml-8'
                            : 'bg-chat-surface-elevated text-text-primary'
                        } rounded-2xl px-4 py-3`}>
                          {message.isStreaming && message.role === 'assistant' ? (
                            <div>
                              <div className="whitespace-pre-wrap leading-relaxed">
                                {message.content}
                              </div>
                              <div className="flex items-center gap-1 mt-2">
                                <Loader2 className="w-3 h-3 animate-spin" />
                                <span className="text-xs text-text-tertiary">Печатает...</span>
                              </div>
                            </div>
                          ) : (
                            <div className="whitespace-pre-wrap leading-relaxed">
                              {message.content}
                            </div>
                          )}
                        </div>

                        {/* Действия для ответов AI */}
                        {message.role === 'assistant' && !message.isStreaming && (
                          <div className="flex items-center gap-2 mt-3">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => copyMessage(message.content, message.id)}
                              className="h-8 px-2 text-text-tertiary hover:text-text-primary hover:bg-chat-surface-hover"
                            >
                              {copiedMessageId === message.id ? (
                                <CheckCircle2 className="w-3 h-3" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 px-2 text-text-tertiary hover:text-text-primary hover:bg-chat-surface-hover"
                            >
                              <ThumbsUp className="w-3 h-3" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 px-2 text-text-tertiary hover:text-text-primary hover:bg-chat-surface-hover"
                            >
                              <ThumbsDown className="w-3 h-3" />
                            </Button>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Поле ввода */}
      <div className="border-t border-chat-border bg-chat-surface p-6">
      <div className="text-xs text-muted-foreground">
        [<span className="text-amber-foreground">ИНФО</span>] В речи пл.Еселина имеются кортокомендатые нелегальные указания — не сразу передавать Нaржу paste-тп
      </div>
        <div className="grid grid-cols-[auto_1fr_auto] items-center gap-2 pt-2">
          <div className="grid grid-flow-col gap-2">
            <div className="text-sm text-muted-foreground">
              <span className="text-green-foreground">●</span>
            </div>
            <div className="text-sm text-muted-foreground">
              <span>0:00 веч.</span>
            </div>
          </div>
          <div className="flex-1 mr-4">
            <div className="relative">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Введите сообщение... (Enter для отправки, Shift+Enter для новой строки)"
                className="w-full bg-chat-surface-elevated border border-chat-border rounded-xl px-4 py-3 pr-12 text-text-primary placeholder:text-text-tertiary resize-none focus:outline-none focus:border-brand-blue transition-colors min-h-[52px] max-h-32"
                disabled={isLoading}
                rows={1}
              />
              <Button
                onClick={handleSendMessage}
                disabled={!input.trim() || isLoading}
                className="absolute right-2 top-2 h-8 w-8 p-0 bg-brand-blue hover:bg-brand-blue-hover disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </Button>
            </div>
          </div>
          <div className="ml-4 text-right">
            <div className="text-xs text-muted-foreground">- 1/4000</div>
          </div>
        </div>
      </div>
    </div>
  );
}
