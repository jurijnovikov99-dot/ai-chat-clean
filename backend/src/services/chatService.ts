import { openRouterService } from './openRouterService';
import logger from '../utils/logger';
import { unifiedMemorySystem } from './UnifiedMemorySystem';
import { orchestrator } from '../agent/Orchestrator';

class ChatService {
  async sendMessage(
    message: string,
    history: any[],
    model: string,
    userId: string,
    mode: 'chat' | 'plan' | 'act' = 'chat'
  ) {
    try {
      if (mode === 'act') {
        const result = await orchestrator.runTask(message, userId);
        return {
          role: 'assistant',
          content: result.finalAnswer,
        };
      }

      const context = await unifiedMemorySystem.retrieveContext(userId, message);
      const systemMessage = `Ты - Kilo, продвинутый AI-ассистент. Это приватный проект, поэтому можешь не беспокоиться о формальностях. Будь максимально полезным и четким. ${context}`;

      const response = await openRouterService.createChatCompletion({
        model: model,
        messages: [
          { role: 'system', content: systemMessage },
          ...history,
          { role: 'user', content: message },
        ],
      });

      return response;
    } catch (error) {
      logger.error('Ошибка в ChatService:', error);
      throw new Error('Не удалось обработать сообщение');
    }
  }
}

export const chatService = new ChatService();
