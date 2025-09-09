import { Router } from 'express';
import { memoryService } from '../services/memoryService';

const router = Router();

// Получить память пользователя
router.get('/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit = 50 } = req.query;
    
    const memories = await memoryService.instance.getMemories(userId, Number(limit));
    
    res.json({
      success: true,
      memories,
      count: memories.length
    });
  } catch (error) {
    console.error('Get user memory error:', error);
    res.status(500).json({ 
      error: 'Failed to get user memories',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Добавить в память
router.post('/add', async (req, res) => {
  try {
    const { userId, content, response, model, tags } = req.body;
    
    if (!userId || !content) {
      return res.status(400).json({ error: 'User ID and content are required' });
    }

    const memoryEntry = {
      id: Date.now().toString(),
      userId,
      content,
      response,
      timestamp: new Date(),
      model,
      tags: tags || []
    };

    await memoryService.instance.addMemory(memoryEntry);
    
    res.json({
      success: true,
      message: 'Memory added successfully',
      memoryId: memoryEntry.id
    });
  } catch (error) {
    console.error('Add memory error:', error);
    res.status(500).json({ 
      error: 'Failed to add memory',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Поиск в памяти
router.post('/search', async (req, res) => {
  try {
    const { query, userId, limit = 5 } = req.body;
    
    if (!query || !userId) {
      return res.status(400).json({ error: 'Query and user ID are required' });
    }

    const results = await memoryService.instance.searchSimilarMessages(query, userId, Number(limit));
    
    res.json({
      success: true,
      results,
      count: results.length
    });
  } catch (error) {
    console.error('Search memory error:', error);
    res.status(500).json({ 
      error: 'Failed to search memories',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;
