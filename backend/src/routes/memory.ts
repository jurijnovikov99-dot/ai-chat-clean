import { Router } from 'express';
import { unifiedMemorySystem } from '../services/UnifiedMemorySystem';

const router = Router();

// Получить историю пользователя
router.get('/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit = 50 } = req.query;
    
    const memories = await unifiedMemorySystem.getHistory(userId, Number(limit));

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

// Добавить запись в память
router.post('/add', async (req, res) => {
  try {
    const { userId, user_query, actual_solution, ...otherFields } = req.body;
    
    if (!userId || !user_query) {
      return res.status(400).json({ error: 'userId and user_query are required' });
    }

    const entry = {
      user_id: userId,
      user_query,
      actual_solution,
      success: true, // По умолчанию
      ...otherFields
    };

    await unifiedMemorySystem.save(entry);
    
    res.json({
      success: true,
      message: 'Memory added successfully'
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
      return res.status(400).json({ error: 'Query and userId are required' });
    }

    const results = await unifiedMemorySystem.search(userId, query, Number(limit));
    
    res.json({
      success: true,
      results: results.relevantMemories,
      count: results.relevantMemories.length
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
