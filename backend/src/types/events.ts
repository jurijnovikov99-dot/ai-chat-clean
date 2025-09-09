export interface BaseEvent {
  id: string;
  timestamp: Date;
  source: string;
}

// Input Events
export interface InputReceivedEvent extends BaseEvent {
  type: 'input.received';
  payload: {
    query: string;
    context: any;
    conversationId?: string;
    userId?: string;
    hasImages: boolean;
    images?: any[];
  };
}

// Router Events  
export interface RouterSelectedEvent extends BaseEvent {
  type: 'router.selected';
  payload: {
    selectedModel: {
      id: string;
      name: string;
      provider: string;
      modelId: string;
    };
    reasoning: string;
    confidence: number;
    taskAnalysis: {
      type: string;
      complexity: number;
      needsVision: boolean;
      needsLongContext: boolean;
      needsDeepReasoning: boolean;
    };
  };
}

// LLM Events
export interface LLMRequestEvent extends BaseEvent {
  type: 'llm.request';
  payload: {
    modelId: string;
    provider: string;
    messages: Array<{role: string; content: string}>;
    conversationId?: string;
  };
}

export interface LLMResponseEvent extends BaseEvent {
  type: 'llm.response';
  payload: {
    modelId: string;
    provider: string;
    content: string;
    conversationId?: string;
    latencyMs: number;
    costTokensIn?: number;
    costTokensOut?: number;
  };
}

// Scoring Events
export interface ScoringDoneEvent extends BaseEvent {
  type: 'scoring.done';
  payload: {
    score: 1 | 2 | 3 | 4 | 5;
    confidence: number;
    reasons: string[];
    tags: string[];
    method: 'inferred' | 'judge';
    signals?: {
      buildPass?: boolean;
      hadRevert?: boolean;
      quickReworks?: number;
      movedOn?: boolean;
      latencyMs?: number;
      costTokensIn?: number;
      costTokensOut?: number;
      filesTouched?: number;
    };
  };
}

// Judge Events
export interface JudgeVerdictEvent extends BaseEvent {
  type: 'judge.verdict';
  payload: {
    verdict: 'continue' | 'retry' | 'route_switch' | 'escalate';
    score: number;
    rationale: string;
    suggestedAction?: string;
    alternativeModel?: string;
  };
}

// Feedback Events
export interface FeedbackAppliedEvent extends BaseEvent {
  type: 'feedback.applied';
  payload: {
    action: string;
    success: boolean;
    details?: any;
    newModel?: string;
    episodeId?: string;
  };
}

// Memory Events
export interface MemoryUpdatedEvent extends BaseEvent {
  type: 'memory.updated';
  payload: {
    memoryId: string;
    memoryType: 'conversation' | 'episode' | 'pattern';
    action: 'created' | 'updated';
    importance: number;
    tags: string[];
  };
}

// Error Events
export interface ErrorEvent extends BaseEvent {
  type: 'error';
  payload: {
    stage: 'input' | 'router' | 'llm' | 'scoring' | 'judge' | 'feedback' | 'memory';
    error: string;
    details?: any;
    recoverable: boolean;
  };
}

// Union type of all events
export type FeedbackEvent = 
  | InputReceivedEvent
  | RouterSelectedEvent  
  | LLMRequestEvent
  | LLMResponseEvent
  | ScoringDoneEvent
  | JudgeVerdictEvent
  | FeedbackAppliedEvent
  | MemoryUpdatedEvent
  | ErrorEvent;

// Event listener types
export type EventListener<T extends FeedbackEvent> = (event: T) => void | Promise<void>;

// Event map for type safety
export interface EventMap {
  'input.received': InputReceivedEvent;
  'router.selected': RouterSelectedEvent;
  'llm.request': LLMRequestEvent;
  'llm.response': LLMResponseEvent;
  'scoring.done': ScoringDoneEvent;
  'judge.verdict': JudgeVerdictEvent;
  'feedback.applied': FeedbackAppliedEvent;  
  'memory.updated': MemoryUpdatedEvent;
  'error': ErrorEvent;
}