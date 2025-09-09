import { unifiedMemorySystem, UnifiedMemoryEntry } from './UnifiedMemorySystem';
import logger from '../utils/logger';

export interface FeedbackData {
  userId: string;
  taskId: string;
  step: number;
  tool: string;
  args: any;
  result: any;
  timestamp: Date;
}

export interface ChatMessageFeedback {
  userId: string;
  messageId: string;
  feedback: 'like' | 'dislike';
  timestamp: Date;
}

class FeedbackService {
  async collect(data: FeedbackData) {
    try {
      await unifiedMemorySystem.saveFeedback(data);
      logger.info('Feedback collected successfully', data);
    } catch (error) {
      logger.error('Error collecting feedback:', error);
    }
  }

  async saveChatMessageFeedback(data: ChatMessageFeedback) {
    try {
      const feedbackValue = data.feedback === 'like' ? 'positive' : 'negative';
      
      await unifiedMemorySystem.updateMessageFeedback(
        data.messageId,
        data.userId,
        feedbackValue
      );

      logger.info('Chat message feedback saved successfully:', data);
    } catch (error) {
      logger.error('Error saving chat message feedback:', error);
      // Re-throw the error to be handled by the route handler
      throw error;
    }
  }
}

export const feedbackService = new FeedbackService();
