import { openRouterService } from '../services/openRouterService';

export interface SupervisionResult {
  success: boolean;
  shouldReplan: boolean;
  feedback: string;
  finalAnswer: string;
}

export class Supervisor {
  async supervise(
    originalTask: string,
    plan: string,
    result: string
  ): Promise<SupervisionResult> {
    const prompt = `
      Ты - AI-супервизор. Твоя задача - оценить результат выполнения плана.

      Оригинальная задача: "${originalTask}"
      План: 
      ${plan}

      Результат выполнения: 
      ${result}

      Оцени, был ли результат успешным.
      - Если да, ответь "yes" и предоставь окончательный ответ пользователю.
      - Если нет, ответь "no", объясни, что пошло не так, и предложи, как можно улучшить план.

      Твой ответ ДОЛЖЕН быть в формате JSON и соответствовать следующей схеме:
      {
        "success": true/false,
        "shouldReplan": true/false,
        "feedback": "Твой отзыв, если что-то пошло не так",
        "finalAnswer": "Окончательный ответ для пользователя"
      }
    `;

    const response = await openRouterService.createChatCompletion({
      model: 'anthropic/claude-3-haiku-20240307',
      messages: [{ role: 'user', content: prompt }],
    });

    try {
      return JSON.parse(response.content);
    } catch (error) {
      console.error('Ошибка парсинга ответа супервизора:', error);
      return {
        success: false,
        shouldReplan: true,
        feedback: 'Ошибка: не удалось получить обратную связь от супервизора.',
        finalAnswer: '',
      };
    }
  }
}

export const supervisor = new Supervisor();