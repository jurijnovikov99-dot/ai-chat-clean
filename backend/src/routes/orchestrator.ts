import { Router } from 'express';
import { orchestrator } from '../agent/Orchestrator';

const router = Router();

// Выполнение задач через оркестратор
router.post('/run-task', async (req, res) => {
  try {
    const { task, userId } = req.body;
    
    if (!task || !userId) {
      return res.status(400).json({ 
        error: 'Task and userId are required' 
      });
    }

    const result = await orchestrator.runTask(task, userId);
    res.json(result);
  } catch (error) {
    console.error('Orchestrator error:', error);
    res.status(500).json({ 
      error: 'Internal server error' 
    });
  }
});

// Получение доступных агентов
router.get('/agents', (req, res) => {
  try {
    const agents = orchestrator.getAvailableAgents();
    res.json({ agents });
  } catch (error) {
    console.error('Agents error:', error);
    res.status(500).json({ 
      error: 'Internal server error' 
    });
  }
});

// Статус системы
router.get('/status', (req, res) => {
  try {
    const status = orchestrator.getSystemStatus();
    res.json(status);
  } catch (error) {
    console.error('Status error:', error);
    res.status(500).json({ 
      error: 'Internal server error' 
    });
  }
});

export default router;