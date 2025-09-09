import express from 'express';
import { chatService } from '../services/chatService';

const router = express.Router();

router.post('/', async (req, res) => {
  try {
    const { message, history, model, mode, userId } = req.body;
    const response = await chatService.sendMessage(message, history, model, userId, mode);
    res.json(response);
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

export default router;
