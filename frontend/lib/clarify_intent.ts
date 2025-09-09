/**
 * 🧠 Intent Clarification System
 * Система уточнения намерений пользователя через мета-роутер
 */

import { Message } from '@/types';

export interface ClarificationRequest {
  messages: Message[];
  context?: Record<string, any>;
  ambiguousIntent?: string;
}

export interface ClarificationResponse {
  needsClarification: boolean;
  clarificationQuestion?: string;
  suggestedActions?: Array<{
    action: string;
    description: string;
    confidence: number;
  }>;
  context?: Record<string, any>;
}

/**
 * Анализирует намерения пользователя и определяет, нужно ли уточнение
 */
export async function clarifyIntentWithMetaRouter(
  request: ClarificationRequest
): Promise<ClarificationResponse> {
  try {
    // Базовый анализ
    const lastMessage = request.messages[request.messages.length - 1];
    if (!lastMessage || !lastMessage.content) {
      return {
        needsClarification: true,
        clarificationQuestion: "Можете уточнить ваш запрос?",
        suggestedActions: []
      };
    }

    // Простейшая логика определения неясных намерений
    const ambiguousPatterns = [
      /^(что|как|когда|где|почему)\s*\?*$/i,
      /^(сделай|создай|напиши)\s*$/i,
      /^(помоги|объясни|расскажи)\s*$/i,
      /^(да|нет|ок|хорошо)\s*$/i
    ];

    const content = lastMessage.content.trim();
    const isAmbiguous = ambiguousPatterns.some(pattern => pattern.test(content));

    if (isAmbiguous) {
      return {
        needsClarification: true,
        clarificationQuestion: `Вы сказали "${content}". Можете уточнить, что именно вы хотите?`,
        suggestedActions: [
          {
            action: "code_help",
            description: "Помощь с программированием",
            confidence: 0.3
          },
          {
            action: "general_question",
            description: "Общий вопрос",
            confidence: 0.3
          },
          {
            action: "task_execution",
            description: "Выполнение задачи",
            confidence: 0.3
          }
        ]
      };
    }

    // Детектор типов задач
    const taskPatterns = {
      coding: [/код/i, /программ/i, /функци/i, /скрипт/i, /bug/i, /ошибк/i],
      file_operations: [/файл/i, /папк/i, /директори/i, /сохрани/i, /открой/i],
      search: [/найди/i, /поиск/i, /ищи/i, /где находится/i],
      explanation: [/объясни/i, /расскажи/i, /что такое/i, /как работает/i]
    };

    const detectedTasks = Object.entries(taskPatterns).filter(([task, patterns]) =>
      patterns.some(pattern => pattern.test(content))
    );

    if (detectedTasks.length > 1) {
      return {
        needsClarification: true,
        clarificationQuestion: "Я вижу несколько возможных задач. Что именно вас интересует?",
        suggestedActions: detectedTasks.map(([task, _]) => ({
          action: task,
          description: getTaskDescription(task),
          confidence: 0.7
        }))
      };
    }

    // Если намерение ясное
    return {
      needsClarification: false,
      context: {
        detectedTask: detectedTasks[0]?.[0] || 'general',
        confidence: 0.8
      }
    };

  } catch (error) {
    console.error('Clarification error:', error);
    return {
      needsClarification: false,
      context: { error: 'Failed to analyze intent' }
    };
  }
}

function getTaskDescription(task: string): string {
  const descriptions: Record<string, string> = {
    coding: "Написание, отладка или объяснение кода",
    file_operations: "Работа с файлами и папками",
    search: "Поиск информации или файлов",
    explanation: "Объяснение концепций или процессов"
  };
  return descriptions[task] || "Общая задача";
}

/**
 * Упрощенная проверка на неполный запрос
 */
export function isIncompleteRequest(message: string): boolean {
  const incompletePatterns = [
    /^(а|и|но|да|нет|ок|хм)\s*$/i,
    /\.\.\.$/, // заканчивается многоточием
    /^[а-яё\s]{1,3}$/i, // слишком короткие русские фразы
    /^[a-z\s]{1,3}$/i   // слишком короткие английские фразы
  ];

  return incompletePatterns.some(pattern => pattern.test(message.trim()));
}