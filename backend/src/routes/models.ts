import { Router } from 'express';
import { openRouterService } from '../services/openRouterService';

const router = Router();

// Функция для форматирования имени модели
const formatModelName = (modelId: string): string => {
  const parts = modelId.split('/');
  const name = parts.length > 1 ? parts[1] : parts[0];
  return name
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

router.get('/', async (req, res) => {
  try {
    const models = await openRouterService.getAvailableModels();
    
    const formattedModels = models.map(modelId => ({
      id: modelId,
      name: formatModelName(modelId),
    }));

    res.json({ success: true, models: formattedModels });
  } catch (error) {
    console.error('[ModelsRoute] Error fetching models:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch models' });
  }
});

export default router;