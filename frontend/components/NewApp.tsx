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
  CheckCircle2,
  Key,
  Play
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { ModelSelector } from './model-selector';
import { ApiKeysManager } from './ApiKeysManager';
import { OrchestratorPanel } from './OrchestratorPanel';
import { useChat } from "@/hooks/useChat";
import { v4 as uuidv4 } from 'uuid';
import { Message } from '@/lib/types';

export default function NewApp() {
  const [userId, setUserId] = useState<string | null>(null);
  const [currentModel, setCurrentModel] = useState<string>('claude-3-opus-20240229');
  const [activeTab, setActiveTab] = useState<'chat' | 'api-keys' | 'orchestrator'>('chat');
  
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
    <div className="flex h-screen bg-gray-900 text-white">
      {/* Левая боковая панель в стиле just-chat */}
      <div className="w-80 bg-gray-800 border-r border-gray-700 flex flex-col">
        {/* Заголовок */}
        <div className="p-4 border-b border-gray-700">
          <h1 className="text-lg font-semibold text-white">AI Chat Clean</h1>
          <p className="text-sm text-gray-400">Powered by your agent system</p>
        </div>
        
        {/* Навигационные вкладки */}
        <div className="p-4 space-y-2">
          <Button 
            variant={activeTab === 'chat' ? 'default' : 'ghost'}
            onClick={() => setActiveTab('chat')}
            className="w-full justify-start text-left"
          >
            <MessageSquare className="w-4 h-4 mr-3" />
            Chat
          </Button>
          <Button 
            variant={activeTab === 'orchestrator' ? 'default' : 'ghost'}
            onClick={() => setActiveTab('orchestrator')}
            className="w-full justify-start text-left"
          >
            <Play className="w-4 h-4 mr-3" />
            Orchestrator
          </Button>
          <Button 
            variant={activeTab === 'api-keys' ? 'default' : 'ghost'}
            onClick={() => setActiveTab('api-keys')}
            className="w-full justify-start text-left"
          >
            <Key className="w-4 h-4 mr-3" />
            API Keys
          </Button>
        </div>
        
        {/* Настройки модели - только для чата */}
        {activeTab === 'chat' && (
          <div className="p-4 border-t border-gray-700 mt-auto">
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-gray-300 mb-2 block">Model</label>
                <ModelSelector
                  currentModel={currentModel}
                  setCurrentModel={setCurrentModel}
                />
              </div>
              
              <Button 
                size="sm" 
                variant="ghost"
                onClick={() => alert('New Chat')}
                className="w-full justify-start"
              >
                <Plus className="w-4 h-4 mr-2" />
                New Chat
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Основная область контента */}
      <div className="flex-1 flex flex-col bg-gray-900">
        {activeTab === 'chat' ? (
          <div className="flex-1 flex flex-col">
            {/* Заголовок чата */}
            <div className="border-b border-gray-700 p-4">
              <h2 className="text-lg font-medium text-white">Chat</h2>
              <p className="text-sm text-gray-400">Conversation with your AI assistant</p>
            </div>

            {/* Область сообщений */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className="max-w-4xl mx-auto space-y-6">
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
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                        message.role === 'user' 
                          ? 'bg-emerald-600' 
                          : 'bg-gray-700'
                      }`}>
                        {message.role === 'user' ? (
                          <User className="w-5 h-5 text-white" />
                        ) : (
                          <Bot className="w-5 h-5 text-gray-300" />
                        )}
                      </div>

                      {/* Контент сообщения */}
                      <div className="flex-1 min-w-0">
                        <div className={`${message.role === 'user' ? 'text-right' : ''}`}>
                          <div className="text-xs text-gray-400 mb-2 font-medium">
                            {message.role === 'user' ? 'You' : (message.model || 'Assistant')}
                          </div>
                        </div>

                        <div className={`${
                          message.role === 'user'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-gray-800 text-gray-100 border border-gray-700'
                        } rounded-lg px-4 py-3 shadow-sm`}>
                          {message.isStreaming && message.role === 'assistant' ? (
                            <div>
                              <div className="whitespace-pre-wrap leading-relaxed">
                                {message.content}
                              </div>
                              <div className="flex items-center gap-2 mt-2">
                                <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                                <span className="text-sm text-gray-400">Typing...</span>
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
                          <div className="flex items-center gap-1 mt-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => copyMessage(message.content, message.id)}
                              className="h-8 px-2 text-gray-400 hover:text-gray-200 hover:bg-gray-700"
                            >
                              {copiedMessageId === message.id ? (
                                <CheckCircle2 className="w-4 h-4" />
                              ) : (
                                <Copy className="w-4 h-4" />
                              )}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 px-2 text-gray-400 hover:text-gray-200 hover:bg-gray-700"
                            >
                              <ThumbsUp className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 px-2 text-gray-400 hover:text-gray-200 hover:bg-gray-700"
                            >
                              <ThumbsDown className="w-4 h-4" />
                            </Button>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
                <div ref={messagesEndRef} />
              </div>
            </div>
          </div>
        ) : activeTab === 'api-keys' ? (
          <div className="flex-1 flex flex-col">
            <div className="border-b border-gray-700 p-4">
              <h2 className="text-lg font-medium text-white">API Keys</h2>
              <p className="text-sm text-gray-400">Manage your API keys for different providers</p>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <div className="max-w-4xl mx-auto">
                <ApiKeysManager />
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col">
            <div className="border-b border-gray-700 p-4">
              <h2 className="text-lg font-medium text-white">Orchestrator</h2>
              <p className="text-sm text-gray-400">Manage your AI agents and run tasks</p>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <div className="max-w-4xl mx-auto">
                <OrchestratorPanel />
              </div>
            </div>
          </div>
        )}

        {/* Поле ввода */}
        {activeTab === 'chat' && (
          <div className="border-t border-gray-700 bg-gray-800 p-6">
            <div className="max-w-4xl mx-auto">
              <div className="relative">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Type your message... (Enter to send, Shift+Enter for new line)"
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 pr-12 text-white placeholder:text-gray-400 resize-none focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors min-h-[52px] max-h-32"
                  disabled={isLoading}
                  rows={1}
                />
                <Button
                  onClick={handleSendMessage}
                  disabled={!input.trim() || isLoading}
                  className="absolute right-2 top-2 h-8 w-8 p-0 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white"
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
