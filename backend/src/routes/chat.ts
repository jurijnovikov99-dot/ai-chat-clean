import { Router } from 'express';
import { ChatService } from '../services/chatService';

const router = Router();
const chatService = new ChatService();

// Отправить сообщение в чат
router.post('/send', async (req, res) => {
  try {
    const { message, context, model } = req.body;
    
    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const response = await chatService.sendMessage(message, context, model);
    
    res.json({
      success: true,
      response: response.content,
      model: response.model,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ 
      error: 'Failed to process message',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Получить историю чата
router.get('/history', async (req, res) => {
  try {
    const { userId, limit = 50 } = req.query;
    
    const history = await chatService.getChatHistory(userId as string, Number(limit));
    
    res.json({
      success: true,
      messages: history,
      count: history.length
    });
  } catch (error) {
    console.error('Get history error:', error);
    res.status(500).json({ 
      error: 'Failed to get chat history',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;
