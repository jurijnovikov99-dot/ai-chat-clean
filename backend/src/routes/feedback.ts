import express from 'express';
import { feedbackService } from '../services/FeedbackService';
import logger from '../utils/logger';

const router = express.Router();

router.post('/', async (req, res) => {
  try {
    const { messageId, feedback, userId } = req.body;
    
    if (!messageId || !userId || !feedback || (feedback !== 'like' && feedback !== 'dislike')) {
      return res.status(400).json({ error: 'Missing required fields or invalid feedback type' });
    }

    const timestamp = new Date();

    await feedbackService.saveChatMessageFeedback({
      userId,
      messageId,
      feedback,
      timestamp,
    });

    res.json({ success: true, message: 'Feedback submitted successfully' });
  } catch (error) {
    logger.error('Error in feedback route:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

export default router;