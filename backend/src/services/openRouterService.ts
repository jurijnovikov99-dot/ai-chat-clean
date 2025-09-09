import axios from 'axios';

export interface OpenRouterResponse {
  content: string;
  model: string;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface ChatCompletionParams {
  model: string;
  messages: Array<{
    role: 'system' | 'user' | 'assistant';
    content: string;
  }>;
  max_tokens?: number;
  temperature?: number;
}

export class OpenRouterService {
  private apiKey: string;
  private baseURL = 'https://openrouter.ai/api/v1';
  private defaultModel = 'deepseek/deepseek-chat';

  constructor() {
    this.apiKey = process.env.OPENROUTER_API_KEY || '';
    if (!this.apiKey) {
      console.warn('[OpenRouterService] API key not found, using mock responses');
    }
  }

  async createChatCompletion(params: ChatCompletionParams): Promise<OpenRouterResponse> {
    try {
      console.log(`[OpenRouterService] Creating chat completion with model: ${params.model || this.defaultModel}`);
      
      if (!this.apiKey) {
        console.log('[OpenRouterService] Using mock response');
        return this.getMockResponse(params);
      }

      const response = await axios.post(
        `${this.baseURL}/chat/completions`,
        {
          model: params.model || this.defaultModel,
          messages: params.messages,
          max_tokens: params.max_tokens || 2000,
          temperature: params.temperature || 0.7
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'http://localhost:3001',
            'X-Title': 'AI Chat Clean'
          },
          timeout: 30000 // 30 секунд
        }
      );

      const choice = response.data.choices?.[0];
      if (!choice?.message?.content) {
        throw new Error('Invalid response format from OpenRouter');
      }

      console.log(`[OpenRouterService] Got response, length: ${choice.message.content.length}`);
      
      return {
        content: choice.message.content,
        model: response.data.model || params.model || this.defaultModel,
        usage: response.data.usage
      };

    } catch (error) {
      console.error('[OpenRouterService] Error:', error);
      
      // Возвращаем mock response при ошибке
      return this.getMockResponse(params);
    }
  }

  async getAvailableModels(): Promise<string[]> {
    try {
      if (!this.apiKey) {
        return this.getMockModels();
      }

      const response = await axios.get(`${this.baseURL}/models`, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`
        }
      });

      return response.data.data?.map((model: any) => model.id) || [];
    } catch (error) {
      console.error('[OpenRouterService] Error getting models:', error);
      return this.getMockModels();
    }
  }

  private getMockResponse(params: ChatCompletionParams): OpenRouterResponse {
    const userMessage = params.messages.find(m => m.role === 'user')?.content || '';
    
    // Простые mock ответы в зависимости от содержания
    let mockContent: string;
    
    if (userMessage.toLowerCase().includes('код') || userMessage.toLowerCase().includes('code')) {
      mockContent = `Вот пример кода для вашего запроса:

\`\`\`javascript
// Mock response for: ${userMessage}
function example() {
  console.log('Hello from AI Chat Clean!');
  return 'This is a mock response';
}
\`\`\`

Это демонстрационный ответ. Для реальных ответов добавьте API ключ OpenRouter.`;
    } else if (userMessage.toLowerCase().includes('привет') || userMessage.toLowerCase().includes('hello')) {
      mockContent = `Привет! 👋

Это AI ассистент. Я здесь чтобы помочь вам с:

• Написанием кода
• Объяснением концепций
• Решением проблем
• Работой с файлами

Для получения реальных ответов от AI, добавьте API ключ OpenRouter в переменные окружения.`;
    } else {
      mockContent = `Я получил ваше сообщение: "${userMessage}"

Это демонстрационный ответ от AI Chat Clean. 

Для получения реальных ответов от нейросети:
1. Получите API ключ с OpenRouter
2. Добавьте его в переменную окружения OPENROUTER_API_KEY
3. Перезапустите сервер

Сейчас вы видите mock ответ для тестирования интерфейса.`;
    }

    return {
      content: mockContent,
      model: params.model || this.defaultModel
    };
  }

  private getMockModels(): string[] {
    return [
      'deepseek/deepseek-chat',
      'openai/gpt-3.5-turbo',
      'anthropic/claude-3-haiku',
      'google/gemini-pro',
      'meta-llama/llama-2-70b-chat'
    ];
  }
}

export const openRouterService = new OpenRouterService();
