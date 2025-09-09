export interface AgentTask {
  id: string;
  type: string;
  description?: string;
  parameters?: any;
}
export interface ExecutionContext {
  [key: string]: any;
  executionId?: string;
  taskId?: string;
  status?: string;
  startTime?: number;
  metrics?: ExecutionMetrics;
}
export interface ExecutionPlan {
  steps: ExecutionStep[];
  id?: string;
}
export interface ExecutionStep {
  toolName?: string;
  parameters?: any;
  required?: boolean;
  description?: string;
}
export interface ExecutionResult {
  metrics?: ExecutionMetrics;
  status?: string;
  [key: string]: any;
}
export enum ExecutionStatus {
  PLANNING = 'PLANNING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  ROLLING_BACK = 'ROLLING_BACK',
  ROLLED_BACK = 'ROLLED_BACK',
  CANCELLING = 'CANCELLING',
  CANCELLED = 'CANCELLED',
  EXECUTING = 'EXECUTING'
}
export interface ExecutionHistory {}
export interface RollbackAction {
  type?: string;
  toolName?: string;
}
export interface ToolExecutionResult {}
export interface ExecutionMetrics {
  stepsCompleted?: number;
  stepsTotal?: number;
  toolsUsed?: any[];
  errors?: any[];
  duration?: number;
}
