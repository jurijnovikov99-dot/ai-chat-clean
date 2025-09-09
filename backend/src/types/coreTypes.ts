// src/types/coreTypes.ts - Основные типы данных для приложения

// User types
export interface User {
  id: string;
  email: string;
  username?: string;
  displayName?: string;
  avatar?: string;
  createdAt: Date;
  updatedAt: Date;
  preferences?: UserPreferences;
}

// Chat types
export interface Chat {
  id: string;
  userId: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
  settings?: ChatSettings;
  messageCount?: number;
}

// Message types
export interface Message {
  id: string;
  chatId: string;
  userId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  metadata?: Record<string, any>;
}

// Pagination
export interface PaginationParams {
  page?: number;
  limit?: number;
  offset?: number;
}

// User preferences
export interface UserPreferences {
  theme?: 'light' | 'dark' | 'auto';
  language?: string;
  notifications?: boolean;
  aiModel?: string;
}

// Chat settings
export interface ChatSettings {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  contextLength?: number;
}

// API Response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  timestamp?: string;
}

// Database types
export interface DatabaseEntity {
  id: string;
  createdAt: Date;
  updatedAt: Date;
}