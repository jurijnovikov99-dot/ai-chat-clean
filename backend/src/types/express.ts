// AI Chat Backend - Express Types & Extensions
import { Request, Response, NextFunction } from 'express';
import type {
  User,
  Chat,
  Message,
  PaginationParams,
  UserPreferences,
  ChatSettings
} from './coreTypes';

// Express Request Extensions
declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      chat?: Chat;
      message?: Message;
      pagination?: PaginationParams;
      requestId: string;
      startTime: number;
      logger?: RequestLogger;
    }
  }
}

// Authentication Types
export interface AuthenticatedUser {
  id: string;
  email?: string;
  username?: string;
  permissions?: Permission[];
  sessionId?: string;
  tokenExp?: number;
}

export interface Permission {
  resource: string;
  actions: string[];
}

// Route Parameters
export interface ChatParams {
  chatId: string;
}

export interface MessageParams extends ChatParams {
  messageId: string;
}

export interface UserParams {
  userId: string;
}

// Query Parameters
export interface ChatListQuery extends PaginationParams {
  search?: string;
  archived?: boolean;
  tags?: string[];
  sortBy?: 'createdAt' | 'updatedAt' | 'title' | 'messageCount';
}

export interface MessageListQuery extends PaginationParams {
  role?: 'user' | 'assistant' | 'system';
  search?: string;
  dateFrom?: string;
  dateTo?: string;
}

export interface UserListQuery extends PaginationParams {
  search?: string;
  role?: 'user' | 'admin' | 'moderator';
  isActive?: boolean;
}

// Request Bodies
export interface CreateChatBody {
  title: string;
  description?: string;
  settings?: Partial<ChatSettings>;
  tags?: string[];
}

export interface UpdateChatBody {
  title?: string;
  description?: string;
  settings?: Partial<ChatSettings>;
  isArchived?: boolean;
}

export interface CreateMessageBody {
  content: string;
  role?: 'user' | 'system';
  parentMessageId?: string;
  attachments?: string[];
}

export interface UpdateMessageBody {
  content?: string;
}

export interface CreateUserBody {
  email: string;
  username: string;
  password: string;
  firstName?: string;
  lastName?: string;
}

export interface UpdateUserBody {
  username?: string;
  firstName?: string;
  lastName?: string;
  avatar?: string;
  preferences?: Partial<UserPreferences>;
}

// Authentication Bodies
export interface LoginBody {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterBody extends CreateUserBody {
  confirmPassword: string;
  acceptTerms: boolean;
}

export interface ChangePasswordBody {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ResetPasswordBody {
  token: string;
  newPassword: string;
  confirmPassword: string;
}

// Response Types
export interface TypedResponse<T = any> extends Response {
  json(body: T): this;
}

export interface AuthResponse {
  user: AuthenticatedUser;
  tokens: {
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
    tokenType: 'Bearer';
  };
}

// Middleware Types
export type AsyncMiddleware<
  TParams = any,
  TQuery = any,
  TBody = any
> = (
  req: Request<TParams, any, TBody, TQuery>,
  res: Response,
  next: NextFunction
) => Promise<void>;

export type ErrorMiddleware = (
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => void | Promise<void>;

// Controller Types
export type Controller<
  TParams = any,
  TQuery = any,
  TBody = any,
  TResponse = any
> = (
  req: Request<TParams, TResponse, TBody, TQuery>,
  res: TypedResponse<TResponse>
) => Promise<void> | void;

export type ChatController<TResponse = any> = Controller<
  ChatParams,
  any,
  any,
  TResponse
>;

export type MessageController<TResponse = any> = Controller<
  MessageParams,
  any,
  any,
  TResponse
>;

export type UserController<TResponse = any> = Controller<
  UserParams,
  any,
  any,
  TResponse
>;

// WebSocket Types
export interface WebSocketConnection {
  id: string;
  userId?: string;
  chatId?: string;
  isAuthenticated: boolean;
  lastActivity: Date;
  metadata: Record<string, any>;
}

// File Upload Types
export interface UploadedFile {
  fieldname: string;
  originalname: string;
  encoding: string;
  mimetype: string;
  size: number;
  destination: string;
  filename: string;
  path: string;
  buffer?: Buffer;
}

export interface FileUploadOptions {
  maxSize: number;
  allowedTypes: string[];
  destination: string;
  preserveOriginalName: boolean;
}

// Validation Types
export interface ValidationSchema {
  params?: Record<string, ValidationRule>;
  query?: Record<string, ValidationRule>;
  body?: Record<string, ValidationRule>;
}

export interface ValidationRule {
  type: 'string' | 'number' | 'boolean' | 'array' | 'object' | 'email' | 'url' | 'uuid';
  required?: boolean;
  min?: number;
  max?: number;
  pattern?: RegExp;
  enum?: any[];
}

// Rate Limiting
export interface RateLimitInfo {
  limit: number;
  remaining: number;
  reset: Date;
  retryAfter?: number;
}

// Request Logging
export interface RequestLogger {
  info(message: string, meta?: any): void;
  warn(message: string, meta?: any): void;
  error(message: string, error?: Error, meta?: any): void;
  debug(message: string, meta?: any): void;
}

export interface RequestLog {
  requestId: string;
  method: string;
  url: string;
  userAgent?: string;
  ip: string;
  userId?: string;
  timestamp: string;
  duration: number;
  statusCode: number;
  responseSize: number;
  error?: string;
}

// Cache Types
export interface CacheOptions {
  ttl: number;
  key?: string;
  tags?: string[];
  compress?: boolean;
}

// Utility Request Handler Types
export type RequestHandler<
  TParams = any,
  TQuery = any,
  TBody = any
> = (
  req: Request<TParams, any, TBody, TQuery>,
  res: Response,
  next: NextFunction
) => void | Promise<void>;

export type ErrorRequestHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => void;

// Re-export Express types
export type { Request, Response, NextFunction };
