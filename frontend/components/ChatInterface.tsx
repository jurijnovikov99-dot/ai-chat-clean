'use client';

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Send, Bot, User, Settings, Mic, MicOff, Volume2, Square, Sparkles } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from '@/components/ui/textarea';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  model?: string;
}

interface Voice {
  id: string;
  name: string;
  accent?: string;
}

interface ChatInterfaceProps {
  className?: string;
}

export default function ChatInterface({ className }: ChatInterfaceProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [voices, setVoices] = useState<Voice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<string>('');
  const [selectedModel, setSelectedModel] = useState<string>('eleven_multilingual_v2');
  const [systemPrompt, setSystemPrompt] = useState<string>('');
  const [isListening, setIsListening] = useState(false);
  const [isPlaying, setIsPlaying] = useState<string | null>(null);
  const [currentAudio, setCurrentAudio] = useState<HTMLAudioElement | null>(null);
  
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  // Загрузка голосов и настроек
  useEffect(() => {
    loadVoices();
    loadSettings();
    initializeSpeechRecognition();
  }, []);

  // Автоскролл к последнему сообщению
  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
    }
  }, [messages]);

  // Загрузка голосов
  const loadVoices = async () => {
    try {
      const response = await fetch('/api/tts/voices');
      const data = await response.json();
      if (data.success) {
        setVoices(data.voices);
        if (data.voices.length > 0 && !selectedVoice) {
          setSelectedVoice(data.voices[0].id);
        }
      }
    } catch (error) {
      console.error('Error loading voices:', error);
    }
  };

  // Загрузка настроек
  const loadSettings = () => {
    const savedSettings = localStorage.getItem('chat-settings');
    if (savedSettings) {
      try {
        const settings = JSON.parse(savedSettings);
        setSelectedVoice(settings.selectedVoice || '');
        setSelectedModel(settings.selectedModel || 'eleven_multilingual_v2');
        setSystemPrompt(settings.systemPrompt || '');
      } catch (error) {
        console.error('Error loading settings:', error);
      }
    }
  };

  // Сохранение настроек
  const saveSettings = () => {
    const settings = {
      selectedVoice,
      selectedModel,
      systemPrompt
    };
    localStorage.setItem('chat-settings', JSON.stringify(settings));
  };

  // Инициализация распознавания речи
  const initializeSpeechRecognition = () => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'ru-RU';

      recognitionRef.current.onresult = (event: any) => {
        let finalTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript;
          }
        }
        if (finalTranscript) {
          setInput(prev => prev + finalTranscript);
        }
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
  };

  // Отправка сообщения
  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: userMessage.content,
          context: { systemPrompt }
        })
      });

      if (!response.ok) {
        throw new Error('Failed to send message');
      }

      const data = await response.json();
      
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.response,
        timestamp: new Date(),
        model: data.model
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Error sending message:', error);
      
      const errorMessage: Message = {
        id: (Date.now() + 2).toString(),
        role: 'assistant',
        content: 'Извините, произошла ошибка при обработке вашего сообщения.',
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  // Озвучивание текста
  const playAudio = async (text: string, messageId: string) => {
    try {
      if (currentAudio) {
        currentAudio.pause();
        currentAudio.currentTime = 0;
      }

      setIsPlaying(messageId);

      const response = await fetch('/api/tts/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text,
          voiceId: selectedVoice,
          modelId: selectedModel
        })
      });

      if (!response.ok) {
        throw new Error('Failed to generate audio');
      }

      const data = await response.json();
      
      const audio = new Audio(data.audioUrl);
      setCurrentAudio(audio);

      audio.onended = () => {
        setIsPlaying(null);
        setCurrentAudio(null);
      };

      audio.onerror = () => {
        setIsPlaying(null);
        setCurrentAudio(null);
      };

      await audio.play();
    } catch (error) {
      console.error('Error playing audio:', error);
      setIsPlaying(null);
    }
  };

  // Остановка воспроизведения
  const stopAudio = () => {
    if (currentAudio) {
      currentAudio.pause();
      currentAudio.currentTime = 0;
      setCurrentAudio(null);
      setIsPlaying(null);
    }
  };

  // Переключение распознавания речи
  const toggleSpeechRecognition = () => {
    if (!recognitionRef.current) {
      alert('Распознавание речи не поддерживается в вашем браузере');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className={`flex h-screen bg-black ${className || ''}`}>
      {/* Основной чат */}
      <div className="flex-1 flex flex-col">
        {/* Минималистичный заголовок */}
        <div className="bg-gray-900 border-b border-gray-700 p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">AI Chat</h1>
              <p className="text-xs text-gray-400">Простой и чистый интерфейс</p>
            </div>
          </div>
          <button
            onClick={() => setShowSettings(true)}
            className="p-2 bg-gray-800 hover:bg-gray-700 rounded-lg border border-gray-600 transition-colors"
          >
            <Settings className="w-4 h-4 text-gray-300" />
          </button>
        </div>

        {/* Область сообщений */}
        <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
          <div className="space-y-4 max-w-4xl mx-auto">
            {messages.length === 0 && (
              <div className="text-center text-gray-400 mt-20">
                <div className="w-16 h-16 mx-auto mb-4 bg-gray-800 rounded-full flex items-center justify-center">
                  <Bot className="w-8 h-8 text-gray-400" />
                </div>
                <h2 className="text-2xl font-bold mb-3 text-white">Начните общение</h2>
                <p className="text-gray-500">Задайте вопрос или используйте голосовой ввод</p>
              </div>
            )}
            
            <AnimatePresence>
              {messages.map((message) => (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`flex items-start gap-3 max-w-[80%] ${message.role === 'user' ? 'flex-row-reverse' : ''}`}>
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                      message.role === 'user' 
                        ? 'bg-blue-600' 
                        : 'bg-gray-700'
                    }`}>
                      {message.role === 'user' ? (
                        <User className="w-5 h-5 text-white" />
                      ) : (
                        <Bot className="w-5 h-5 text-white" />
                      )}
                    </div>
                    
                    <div className={`p-3 rounded-lg ${
                      message.role === 'user'
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-800 text-gray-100'
                    }`}>
                      <div className="whitespace-pre-wrap text-sm leading-relaxed">{message.content}</div>
                      {message.model && (
                        <div className={`text-xs mt-2 opacity-70 ${message.role === 'user' ? 'text-blue-200' : 'text-gray-400'}`}>
                          {message.model}
                        </div>
                      )}
                      {message.role === 'assistant' && (
                        <button
                          onClick={() => isPlaying === message.id ? stopAudio() : playAudio(message.content, message.id)}
                          className="mt-2 p-1 bg-gray-700 hover:bg-gray-600 rounded-md transition-colors"
                        >
                          {isPlaying === message.id ? (
                            <Square className="w-3 h-3 text-gray-300" />
                          ) : (
                            <Volume2 className="w-3 h-3 text-gray-300" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            
            {isLoading && (
              <div className="flex justify-start">
                <div className="flex items-start gap-3 max-w-[80%]">
                  <div className="w-10 h-10 bg-gray-700 rounded-full flex items-center justify-center">
                    <Bot className="w-5 h-5 text-gray-400" />
                  </div>
                  <div className="p-3 rounded-lg bg-gray-800 text-gray-100">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" />
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style={{animationDelay: '0.2s'}} />
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style={{animationDelay: '0.4s'}} />
                      <span className="text-xs ml-1">Думаю...</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Поле ввода */}
        <div className="p-4 bg-gray-900 border-t border-gray-700">
          <div className="flex gap-3 max-w-4xl mx-auto">
            <button
              onClick={toggleSpeechRecognition}
              className={`p-3 rounded-lg border transition-colors ${
                isListening 
                  ? 'bg-red-600 border-red-500 text-white' 
                  : 'bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-700'
              }`}
            >
              {isListening ? (
                <MicOff className="w-4 h-4" />
              ) : (
                <Mic className="w-4 h-4" />
              )}
            </button>
            
            <div className="flex-1">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Введите сообщение..."
                className="w-full p-3 bg-gray-800 border-gray-700 rounded-lg text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                disabled={isLoading}
              />
            </div>
            
            <button
              onClick={sendMessage}
              disabled={!input.trim() || isLoading}
              className="p-3 bg-blue-600 hover:bg-blue-700 rounded-lg text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <p className="text-center text-xs text-gray-500 mt-3">
            {isListening ? 'Говорите...' : 'Enter для отправки'}
          </p>
        </div>
      </div>

      {/* Настройки модальное окно */}
      <Dialog open={showSettings} onOpenChange={setShowSettings}>
        <DialogContent className="bg-gray-900 border-gray-700 text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg text-white">Настройки</DialogTitle>
            <DialogDescription className="text-gray-400">
              Настройте голос и поведение AI
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Голос для озвучивания
              </label>
              <Select value={selectedVoice} onValueChange={setSelectedVoice}>
                <SelectTrigger className="bg-gray-800 border-gray-700 text-white rounded-lg">
                  <SelectValue placeholder="Выберите голос" />
                </SelectTrigger>
                <SelectContent className="bg-gray-800 border-gray-700 rounded-lg">
                  {voices.map((voice) => (
                    <SelectItem key={voice.id} value={voice.id} className="text-white hover:bg-gray-700">
                      {voice.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Системный промпт
              </label>
              <Textarea
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                placeholder="Опишите как AI должен себя вести..."
                className="bg-gray-800 border-gray-700 text-white rounded-lg min-h-[80px]"
              />
            </div>
            <button
              onClick={saveSettings}
              className="w-full py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-white font-medium transition-colors"
            >
              Сохранить настройки
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
