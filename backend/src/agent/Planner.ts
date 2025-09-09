import { openRouterService } from '../services/openRouterService';
import { toolRegistry } from './tools/ToolRegistry';
import { Plan } from './types';

export class Planner {
  async createPlan(task: string, feedback?: string): Promise<Plan> {
    const tools = toolRegistry.getAll();
    const toolDescriptions = tools.map(t => `- ${t.name}: ${t.description}`).join('\n');

    const feedbackSection = feedback
      ? `
      Предыдущая попытка провалилась. Вот отзыв, который нужно учесть:
      ${feedback}
    `
      : '';

    const prompt = `
      Ты - AI-планировщик, который должен создать пошаговый план для решения задачи.
      Задача: "${task}"
      ${feedbackSection}

      Доступные инструменты:
      ${toolDescriptions}

      Твой ответ ДОЛЖЕН быть в формате JSON и соответствовать следующей схеме:
      {
        "thought": "Краткое описание твоего плана",
        "actions": [
          {
            "tool": "название_инструмента",
            "args": { "arg1": "value1", ... }
          }
        ]
      }
    `;

    const response = await openRouterService.createChatCompletion({
      model: 'anthropic/claude-3-haiku-20240307',
      messages: [{ role: 'user', content: prompt }],
    });

    try {
      return JSON.parse(response.content);
    } catch (error) {
      console.error('Ошибка парсинга плана:', error);
      return {
        thought: 'Ошибка: не удалось создать план.',
        actions: [],
      };
    }
  }
}