'use client';

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Bot, User, Settings, Mic, MicOff, Volume2, Square, Sparkles } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { MarkdownRenderer } from './ui/markdown-renderer';
import { Toolbar } from './Toolbar';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import ToolsPanel from './ToolsPanel';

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

interface Tool {
  id: string;
  name: string;
  description: string;
}

interface ChatInterfaceProps {
  className?: string;
}

export default function ChatInterface({ className }: ChatInterfaceProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [planModel, setPlanModel] = useState<string>('claude-3-haiku-20240307');
  const [actModel, setActModel] = useState<string>('claude-3-opus-20240229');
  const [models, setModels] = useState<{ id: string; name: string }[]>([]);
  const [voices, setVoices] = useState<{ id: string; name: string }[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<string>('Rachel');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [systemPrompt, setSystemPrompt] = useState('');
  const [currentMode, setCurrentMode] = useState<'plan' | 'act'>('act');
  const [selectedModel, setSelectedModel] = useState<string>(''); // Добавлено для исправления ошибки
  const [isPlaying, setIsPlaying] = useState<string | null>(null);

  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  
  const handleSelectTool = async (toolId: string) => {
    console.log('Selected tool:', toolId);
    
    try {
      const response = await fetch('/api/tools/execute', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          toolId,
          parameters: {} // Можно добавить параметры по необходимости
        })
      });

      const data = await response.json();
      
      if (data.success) {
        // Добавить результат в чат
        const resultMessage: Message = {
          id: Date.now().toString(),
          role: 'assistant',
          content: `Tool executed successfully: ${JSON.stringify(data.result, null, 2)}`,
          timestamp: new Date()
        };
        
        setMessages(prev => [...prev, resultMessage]);
      } else {
        console.error('Tool execution failed:', data.error);
      }
    } catch (error) {
      console.error('Error executing tool:', error);
    }
  };

  // Загрузка голосов и настроек
  useEffect(() => {
    loadVoices();
    loadSettings();
    loadModels();
    initializeSpeechRecognition();
  }, []);

  // Автоскролл к последнему сообщению
  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
    }
  }, [messages]);

  // Загрузка моделей с OpenRouter
  const loadModels = async () => {
    try {
      const response = await fetch('/api/models');
      const data = await response.json();
      if (data.success && Array.isArray(data.models)) {
        setModels(data.models);
        // Устанавливаем модели по умолчанию, если они есть в списке
        if (!planModel && data.models.some((m: any) => m.id === 'claude-3-haiku-20240307')) {
          setPlanModel('claude-3-haiku-20240307');
        }
        if (!actModel && data.models.some((m: any) => m.id === 'claude-3-opus-20240229')) {
          setActModel('claude-3-opus-20240229');
        }
      } else {
        console.error('Failed to load models:', data.error);
      }
    } catch (error) {
      console.error('Error loading models:', error);
    }
  };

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
    setShowSettings(false);
  };

  // Инициализация распознавания речи
  const initializeSpeechRecognition = () => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'ru-RU'; // Only Russian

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
    } else {
      console.error('Web Speech API not supported');
    }
  };

  // Голосовой ввод (STT)
  const handleMic = () => {
    if (!recognitionRef.current) {
      console.error('Speech recognition not initialized.');
      return;
    }
    if (isListening) {
      recognitionRef.current.stop();
    } else {
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  // Прослушивание ответа (TTS)
  const playAudio = async (text: string, messageId: string) => {
    if (isSpeaking) return;
    setIsSpeaking(true);
    setIsPlaying(messageId);
    try {
      const apiKey = localStorage.getItem('elevenlabs_key') || process.env.ELEVENLABS_API_KEY;
      if (!apiKey) {
        throw new Error('API key for ElevenLabs not found');
      }
      const response = await fetch('/api/tts/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voiceId: selectedVoice }),
      });
      if (!response.ok) throw new Error('Failed to generate audio');
      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      const audio = new Audio(audioUrl);
      audio.lang = 'ru-RU'; // For Russian pronunciation
      audio.play();
      audio.onended = () => {
        setIsSpeaking(false);
        setIsPlaying(null);
        URL.revokeObjectURL(audioUrl);
      };
    } catch (error) {
      console.error('TTS error:', error);
      setIsSpeaking(false);
      setIsPlaying(null);
    }
  };

  const stopAudio = () => {
    // Логика остановки аудио (пока не реализована)
    setIsSpeaking(false);
    setIsPlaying(null);
  };

  const handleListen = async () => {
    const lastAssistantMessage = messages.slice().reverse().find(m => m.role === 'assistant');
    if (lastAssistantMessage) {
      playAudio(lastAssistantMessage.content, lastAssistantMessage.id);
    }
  };

  const handleSendMessage = async () => {
    if (!input.trim()) return;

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
          model: selectedModel, // Используем выбранную модель
          context: { 
            systemPrompt,
            mode: currentMode,
            planModel,
            actModel
          }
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

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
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
              <p className="text-xs text-gray-400">Простой и честный интерфейс</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ToolsPanel onSelectTool={handleSelectTool} />
            <button
              onClick={() => setShowSettings(true)}
              className="p-2 bg-gray-800 hover:bg-gray-700 rounded-lg border border-gray-600 transition-colors"
            >
              <Settings className="w-4 h-4 text-gray-300" />
            </button>
          </div>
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
          <div className="max-w-4xl mx-auto">
            {/* Панель выбора режима и моделей */}
            <div className="grid grid-cols-3 gap-4 mb-3">
              <div className="col-span-1">
                <Label className="text-xs text-gray-400">Режим</Label>
                <RadioGroup
                  defaultValue="act"
                  value={currentMode}
                  onValueChange={(value: string) => setCurrentMode(value as 'plan' | 'act')}
                  className="flex items-center mt-2"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="plan" id="plan" />
                    <Label htmlFor="plan">План</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="act" id="act" />
                    <Label htmlFor="act">Действие</Label>
                  </div>
                </RadioGroup>
              </div>
              <div className="col-span-1">
                <Label htmlFor="plan-model" className="text-xs text-gray-400">Модель Планировщика</Label>
                <Select value={planModel} onValueChange={setPlanModel}>
                  <SelectTrigger id="plan-model" className="mt-1 bg-gray-800 border-gray-700 text-white rounded-lg">
                    <SelectValue placeholder="Выберите модель" />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-700 rounded-lg">
                    {models.map((model) => (
                      <SelectItem key={model.id} value={model.id} className="text-white hover:bg-gray-700">
                        {model.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-1">
                <Label htmlFor="act-model" className="text-xs text-gray-400">Модель Исполнителя</Label>
                <Select value={actModel || ''} onValueChange={setActModel}>
                  <SelectTrigger id="act-model" className="mt-1 bg-gray-800 border-gray-700 text-white rounded-lg">
                    <SelectValue placeholder="Выберите модель" />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-700 rounded-lg">
                    {models.map((model) => (
                      <SelectItem key={model.id} value={model.id} className="text-white hover:bg-gray-700">
                        {model.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="flex-1 relative">
                <Textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Введите ваш запрос..."
                  className="w-full p-4 pr-20 rounded-lg bg-chat-surface border border-chat-border focus:ring-brand-blue"
                  rows={1}
                />
                <Button 
                  onClick={handleSendMessage}
                  className="absolute right-4 top-1/2 -translate-y-1/2 bg-brand-blue hover:bg-brand-blue-hover"
                  size="sm"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
              <Toolbar 
                onListen={handleListen}
                onMic={handleMic}
                isListening={isListening}
                isSpeaking={isSpeaking}
              />
            </div>
            <p className="text-center text-xs text-gray-500 mt-3">
              {isListening ? 'Говорите...' : 'Enter для отправки'}
            </p>
          </div>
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
