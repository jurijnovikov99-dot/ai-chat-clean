// Минимальные типы для инструментов-агентов
export interface BaseTool {
  name: string;
  description?: string;
  category?: string;
  execute(params: any, context?: any): Promise<ToolResult>;
}

export interface ToolResult {
  success: boolean;
  data?: any;
  error?: string;
  timestamp?: string;
  executionTime?: number;
  metadata?: any;
}

export interface ToolContext {
  userId: string;
  sessionId?: string;
  agentId?: string;
  workingDirectory?: string;
  maxExecutionTime?: number;
  googleAccessToken?: string;
  [key: string]: any;
}

export interface ToolError {
  message: string;
  code?: string;
}

export interface ToolMetadata {
  name: string;
  description?: string;
  category?: string;
  version?: string;
  author?: string;
  capabilities?: string[];
  requirements?: string[];
  securityLevel?: string;
}

export interface ToolPerformanceMetrics {
  averageExecutionTime: number;
  successRate: number;
  errorCount: number;
  lastError?: string;
  lastErrorTimestamp?: Date;
}

// File operation parameter types
export interface FileReadParams {
  path: string;
  encoding?: BufferEncoding;
  maxSize?: number;
}

export interface FileWriteParams {
  path: string;
  content: string | Buffer;
  encoding?: BufferEncoding;
  createBackup?: boolean;
  overwrite?: boolean;
  createDirs?: boolean;
  backup?: boolean;
}

export interface FileListParams {
  path: string;
  recursive?: boolean;
  includeHidden?: boolean;
  pattern?: string;
  maxDepth?: number;
}

export interface FileDeleteParams {
  path: string;
  createBackup?: boolean;
  force?: boolean;
  backup?: boolean;
  recursive?: boolean;
}

export interface FileMoveParams {
  source: string;
  destination: string;
  createBackup?: boolean;
  overwrite?: boolean;
  createDirs?: boolean;
}

export interface FileInfo {
  name: string;
  path: string;
  size: number;
  isDirectory: boolean;
  isFile: boolean;
  modified: Date;
  created?: Date;
  permissions: string;
  checksum?: string;
  type?: 'file' | 'directory' | 'symlink';
}

// System operation parameter types
export interface RunCommandParams {
  command: string;
  args?: string[];
  workingDirectory?: string;
  timeout?: number;
  env?: Record<string, string>;
  cwd?: string;
  shell?: string;
}

export interface CommandResult {
  success: boolean;
  stdout?: string;
  stderr?: string;
  exitCode?: number;
  executionTime?: number;
}

export interface SystemInfo {
  platform: string;
  arch: string;
  release: string;
  hostname: string;
  uptime: number;
  loadavg: number[];
  totalmem: number;
  freemem: number;
  cpus: any[];
}

export interface ProcessInfo {
  pid: number;
  name: string;
  cmd: string;
  cpu: number;
  memory: number;
  status: string;
  user: string;
}

export interface ServiceStatus {
  name: string;
  status: 'running' | 'stopped' | 'failed' | 'unknown';
  pid?: number;
  uptime?: number;
  memory?: number;
  cpu?: number;
}

// Search tool parameter types
export interface SearchParams {
  query: string;
  limit?: number;
  offset?: number;
  type?: 'web' | 'image' | 'video' | 'news';
}

export interface SearchResult {
  title: string;
  url: string;
  snippet?: string;
  source?: string;
  relevance?: number;
}

// Memory operation parameter types
export interface MemorySearchParams {
  query: string;
  limit?: number;
  threshold?: number;
  userId?: string;
}

export interface MemoryStoreParams {
  content: string;
  type?: string;
  metadata?: Record<string, any>;
  userId?: string;
}

// Agent Executor types
export interface AgentTask {
  id: string;
  type: string;
  description: string;
  parameters: any;
  priority?: number;
  userId?: string;
  sessionId?: string;
  createdAt?: Date;
  deadline?: Date;
}

export interface ExecutionContext {
  executionId?: string;
  taskId?: string;
  status?: ExecutionStatus;
  startTime?: number;
  endTime?: number;
  currentStep?: number;
  currentTool?: string;
  error?: Error;
  cancelRequested?: boolean;
  userId?: string;
  sessionId?: string;
  metrics?: ExecutionMetrics;
  plan?: ExecutionPlan;
}

export interface ExecutionPlan {
  id: string;
  steps: ExecutionStep[];
  rollbackSupported?: boolean;
  estimatedDuration?: number;
  requirements?: string[];
}

export interface ExecutionStep {
  toolName?: string;
  description?: string;
  parameters: any;
  required?: boolean;
  timeout?: number;
  retryCount?: number;
  dependencies?: string[];
}

export interface ExecutionResult {
  executionId: string;
  taskId: string;
  status: string;
  results: ToolExecutionResult[];
  metrics: ExecutionMetrics;
  duration: number;
  error?: Error;
}

export enum ExecutionStatus {
  PENDING = 'pending',
  PLANNING = 'planning', 
  EXECUTING = 'executing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
  CANCELLING = 'cancelling',
  ROLLING_BACK = 'rolling_back',
  ROLLED_BACK = 'rolled_back'
}

export interface ExecutionHistory {
  executionId: string;
  taskId: string;
  taskType: string;
  status: ExecutionStatus;
  startTime: number;
  endTime: number;
  duration: number;
  stepsCompleted: number;
  stepsTotal: number;
  toolsUsed: string[];
  success: boolean;
  error?: string;
}

export interface RollbackAction {
  type: string;
  toolName?: string;
  parameters: any;
  description?: string;
  timestamp: number;
}

export interface ToolExecutionResult {
  stepIndex: number;
  toolName?: string;
  parameters: any;
  result?: any;
  error?: Error;
  duration: number;
  success: boolean;
  timestamp: number;
}

export interface ExecutionMetrics {
  stepsCompleted: number;
  stepsTotal: number;
  toolsUsed: string[];
  errors: Array<{ step: string; error: string }>;
  duration: number;
  memoryUsage?: number;
  cpuUsage?: number;
}
