import { openRouterService } from './openRouterService';
import { memoryService } from './memoryService';
import { intentAnalysisSystem } from './intentAnalysisSystem';
import { paradoxHandler } from './paradox_handling_system';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  model?: string;
}

export interface ChatResponse {
  content: string;
  model: string;
  timestamp: Date;
}

export class ChatService {
  private defaultModel = 'deepseek/deepseek-chat';

  async sendMessage(message: string, context?: any, model?: string): Promise<ChatResponse> {
    try {
      console.log(`[ChatService] Processing message: "${message.substring(0, 50)}..."`);

      // Анализ намерений
      const intent = await intentAnalysisSystem.analyzeIntent(message);
      console.log(`[ChatService] Intent detected: ${intent}`);

      // Проверка на парадоксы
      const paradoxCheck = await paradoxHandler.detectParadox(message);
      if (paradoxCheck.isParadox) {
        console.log('[ChatService] Paradox detected, using special handling');
        const paradoxResponse = await this.handleParadox(message, paradoxCheck);
        return paradoxResponse;
      }

      // Поиск в памяти
      const memoryContext = await memoryService.instance.searchSimilarMessages(message, 'user', 5);
      console.log(`[ChatService] Found ${memoryContext.length} relevant memories`);

      // Формируем контекст
      const enhancedContext = this.buildContext(message, context, memoryContext, intent);

      // Отправляем в OpenRouter
      const selectedModel = model || this.defaultModel;
      const response = await openRouterService.createChatCompletion({
        model: selectedModel,
        messages: enhancedContext,
        max_tokens: 2000,
        temperature: 0.7
      });

      console.log(`[ChatService] Got response from ${selectedModel}`);

      // Сохраняем в память
      await memoryService.instance.addMemory({
        id: Date.now().toString(),
        userId: 'user',
        content: message,
        response: response.content,
        timestamp: new Date(),
        model: selectedModel
      });

      return {
        content: response.content,
        model: selectedModel,
        timestamp: new Date()
      };

    } catch (error) {
      console.error('[ChatService] Error:', error);
      throw error;
    }
  }

  async getChatHistory(userId: string, limit: number): Promise<ChatMessage[]> {
    try {
      console.log(`[ChatService] Getting history for user: ${userId}, limit: ${limit}`);
      
      // Получаем из памяти
      const memories = await memoryService.instance.getMemories(userId, limit);
      
      // Конвертируем в формат сообщений
      const messages: ChatMessage[] = [];
      
      memories.forEach(memory => {
        messages.push({
          id: memory.id,
          role: 'user',
          content: memory.content,
          timestamp: new Date(memory.timestamp),
          model: memory.model
        });
        
        if (memory.response) {
          messages.push({
            id: memory.id + '_response',
            role: 'assistant',
            content: memory.response,
            timestamp: new Date(memory.timestamp),
            model: memory.model
          });
        }
      });

      return messages.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
    } catch (error) {
      console.error('[ChatService] Get history error:', error);
      return [];
    }
  }

  private buildContext(message: string, context?: any, memories?: any[], intent?: string): any[] {
    const messages: any[] = [];

    // Системное сообщение
    messages.push({
      role: 'system',
      content: `Ты AI ассистент. Отвечай кратко и по существу. Контекст: ${intent || 'общий вопрос'}`
    });

    // Добавляем память
    if (memories && memories.length > 0) {
      const memoryContext = memories.map(m => `Предыдущий разговор: ${m.content} → ${m.response}`).join('\n');
      messages.push({
        role: 'system',
        content: `Контекст из памяти:\n${memoryContext}`
      });
    }

    // Добавляем пользовательское сообщение
    messages.push({
      role: 'user',
      content: message
    });

    return messages;
  }

  private async handleParadox(message: string, paradoxCheck: any): Promise<ChatResponse> {
    const resolution = await paradoxHandler.resolveParadox(message, paradoxCheck);
    
    return {
      content: resolution.resolution,
      model: this.defaultModel,
      timestamp: new Date()
    };
  }
}
