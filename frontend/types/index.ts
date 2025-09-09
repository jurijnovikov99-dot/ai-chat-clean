/**
 * 🏷️ Global Types for AI Chat Frontend
 */

// Message interface for chat
export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  status?: 'sent' | 'sending' | 'error' | 'typing';
  model?: string;
  provider?: string;
  thinking?: string;
  reasoning?: string;
  confidence?: number;
  router_used?: string;
  router_id?: string;
  execution_plan?: any;
  specialists_used?: any[];
  images?: string[]; // For image URLs in messages
  toolsUsed?: string[]; // Tools used in this message
  specialists?: any[]; // Specialists involved in this message
  isStreaming?: boolean; // If message is being streamed
  metadata?: {
    imageUrls?: string[];
    toolsUsed?: string[];
    conversationId?: string;
    messageType?: 'text' | 'image' | 'tool_result';
  };
}

// Model interface for model selection
export interface Model {
  id: string;
  name: string;
  provider: string;
  description?: string;
  capabilities?: string[];
  contextLimit?: number;
  costLevel?: 'low' | 'medium' | 'high';
  isAvailable?: boolean;
  supportsVision?: boolean;
  supportsTools?: boolean;
}

// Preset info for enhanced model selector
export interface PresetInfo {
  id: string;
  name: string;
  description: string;
  models: Model[];
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
}

// Conversation interface
export interface Conversation {
  id: string;
  userId: string;
  title: string;
  messages: Message[];
  createdAt: Date;
  updatedAt: Date;
  model?: string;
  provider?: string;
  metadata?: Record<string, any>;
}

// User interface
export interface User {
  id: string;
  email?: string;
  name?: string;
  preferences?: {
    defaultModel?: string;
    defaultProvider?: string;
    theme?: 'light' | 'dark';
    language?: string;
  };
}

// API Response interfaces
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface ChatResponse {
  content: string;
  model: string;
  provider: string;
  modelId: string;
  router_used?: string;
  router_id?: string;
  reasoning?: string;
  confidence?: number;
  execution_plan?: any;
  specialists_used?: any[];
  timestamp?: string;
  thinking?: string;
}

// Tool interfaces
export interface Tool {
  id: string;
  name: string;
  description: string;
  parameters?: Record<string, any>;
  category?: string;
  isEnabled?: boolean;
}

export interface ToolResult {
  tool: string;
  success: boolean;
  data?: any;
  error?: string;
  executionTime?: number;
}

// Memory interfaces
export interface MemoryEntry {
  id: string;
  userId: string;
  chatId?: string;
  type: 'conversation' | 'fact' | 'preference' | 'skill';
  content: any;
  timestamp: Date;
  importance: number;
  tags: string[];
  conversationId?: string;
}

// Workspace interfaces
export interface WorkspaceFile {
  path: string;
  name: string;
  type: 'file' | 'directory';
  size?: number;
  lastModified?: Date;
  content?: string;
  isOpen?: boolean;
  isDirty?: boolean;
}

export interface WorkspaceProject {
  id: string;
  name: string;
  path: string;
  type: string;
  files: WorkspaceFile[];
  isIndexed: boolean;
  lastIndexed?: Date;
}

// Component Props interfaces
export interface BaseComponentProps {
  className?: string;
  children?: React.ReactNode;
}

// Router context interfaces
export interface RouterContext {
  hasImages?: boolean;
  images?: Array<{ url: string }>;
  hasWorkspaceOpen?: boolean;
  currentProject?: string;
  conversationHistory?: Message[];
  previousIntents?: any[];
  systemPrompt?: string;
  autoMode?: boolean;
  toolsUsed?: string[];
  messageHistory?: number;
  hasSystemMessages?: boolean;
}

// Intent analysis interfaces
export interface IntentAnalysis {
  primary_intent: string;
  secondary_intents: string[];
  confidence: number;
  complexity_level: number;
  needs_vision: boolean;
  needs_workspace: boolean;
  needs_long_context: boolean;
  needs_deep_reasoning: boolean;
  reasoning: string;
}

// Agent state interfaces
export interface AgentState {
  isProcessing: boolean;
  currentModel?: string;
  currentProvider?: string;
  lastResponse?: ChatResponse;
  activeTools: string[];
  workspace?: WorkspaceProject;
}

// Error interfaces
export interface AppError {
  code: string;
  message: string;
  details?: any;
  timestamp: Date;
}