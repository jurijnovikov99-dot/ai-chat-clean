/**
 * 🗄️ Global Store for Chat Application
 * Simple store implementation for frontend state management
 */

import { useState, useEffect } from 'react';

interface ChatConfig {
  currentModel: string;
  currentProvider: string;
  autoMode: boolean;
  voiceEnabled: boolean;
  theme: 'light' | 'dark';
  temperature: number;
  maxTokens: number;
  systemPrompt: string;
  streamingEnabled: boolean;
  mode: 'chat' | 'analysis' | 'text_processing';
  maxFileSize: number;
  uploadEnabled: boolean;
  selectedModels: string[];
}

interface ChatState {
  currentModel: string;
  currentProvider: string;
  autoMode: boolean;
  voiceEnabled: boolean;
  theme: 'light' | 'dark';
  conversations: any[];
  apiKeys: Record<string, string>;
  config: ChatConfig;
}

// Default config
const defaultConfig: ChatConfig = {
  currentModel: 'glm-4.5',
  currentProvider: 'openrouter',
  autoMode: false,
  voiceEnabled: false,
  theme: 'dark',
  temperature: 0.7,
  maxTokens: 2048,
  systemPrompt: 'Ты умный AI-ассистент. Отвечай четко и полезно.',
  streamingEnabled: true,
  mode: 'chat',
  maxFileSize: 10 * 1024 * 1024, // 10MB
  uploadEnabled: true,
  selectedModels: ['glm-4.5', 'qwen3-coder']
};

// Default state
const defaultState: ChatState = {
  currentModel: 'glm-4.5',
  currentProvider: 'openrouter',
  autoMode: false,
  voiceEnabled: false,
  theme: 'dark',
  conversations: [],
  apiKeys: {},
  config: { ...defaultConfig }
};

// Simple state management
let globalState = { ...defaultState };
const subscribers = new Set<(state: ChatState) => void>();

// Store API
export const chatStore = {
  getState: () => ({ ...globalState }),
  
  setState: (newState: Partial<ChatState>) => {
    globalState = { ...globalState, ...newState };
    subscribers.forEach(callback => callback(globalState));
  },
  
  subscribe: (callback: (state: ChatState) => void) => {
    subscribers.add(callback);
    return () => subscribers.delete(callback);
  },
  
  // Convenience methods
  setModel: (model: string, provider: string) => {
    chatStore.setState({ currentModel: model, currentProvider: provider });
  },
  
  setAutoMode: (enabled: boolean) => {
    chatStore.setState({ autoMode: enabled });
  },
  
  setVoiceEnabled: (enabled: boolean) => {
    chatStore.setState({ voiceEnabled: enabled });
  },
  
  setTheme: (theme: 'light' | 'dark') => {
    chatStore.setState({ theme });
  },
  
  setApiKey: (provider: string, key: string) => {
    const apiKeys = { ...globalState.apiKeys, [provider]: key };
    chatStore.setState({ apiKeys });
  },
  
  updateConfig: (newConfig: Partial<ChatConfig>) => {
    const config = { ...globalState.config, ...newConfig };
    chatStore.setState({ config });
  }
};

// React hook for using the store
export const useChatStore = () => {
  const [state, setState] = useState(globalState);
  
  useEffect(() => {
    const unsubscribe = chatStore.subscribe(setState);
    return () => {
      // Store cleanup if needed
    };
  }, []);
  
  return {
    ...state,
    setModel: chatStore.setModel,
    setAutoMode: chatStore.setAutoMode,
    setVoiceEnabled: chatStore.setVoiceEnabled,
    setTheme: chatStore.setTheme,
    setApiKey: chatStore.setApiKey,
    updateConfig: chatStore.updateConfig
  };
};

export default chatStore;