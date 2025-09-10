import axios from 'axios';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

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
    content: string | Array<Record<string, any>>; // Допускаем сложный контент для vision
  }>;
  max_tokens?: number;
  temperature?: number;
}

export interface EmbeddingParams {
  model: string;
  input: string;
}

export class OpenRouterService {
  private apiKey: string;
  private baseURL = 'https://openrouter.ai/api/v1';
  private defaultModel = 'deepseek/deepseek-chat';

  constructor() {
    // Try to load API key from environment variables first
    this.apiKey = process.env.OPENROUTER_API_KEY || '';
    
    // If not found in environment, try to load from .kilocode config
    if (!this.apiKey) {
      try {
        const fs = require('fs');
        const path = require('path');
        const configPath = path.join(process.cwd(), '.kilocode', 'rules', 'api-keys.json');
        if (fs.existsSync(configPath)) {
          const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
          if (config.openrouter && config.openrouter.key) {
            this.apiKey = config.openrouter.key;
          }
        }
      } catch (error) {
        console.warn('[OpenRouterService] Could not load API key from config file:', error);
      }
    }
    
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

  async createVisionCompletion(imageUrl: string, prompt: string, model: string): Promise<OpenRouterResponse> {
    const params: ChatCompletionParams = {
      model: model || 'anthropic/claude-3-haiku-20240307', // Claude 3 Haiku поддерживает vision
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: {
                url: imageUrl,
              },
            },
            {
              type: 'text',
              text: prompt,
            },
          ],
        },
      ],
      max_tokens: 1024,
    };
    return this.createChatCompletion(params);
  }

  async createEmbedding(input: string, model: string): Promise<number[]> {
    try {
      console.log(`[OpenRouterService] Creating embedding with model: ${model}`);

      if (!this.apiKey) {
        console.log('[OpenRouterService] Using mock embedding');
        return Array.from({ length: 1536 }, () => Math.random());
      }

      const response = await axios.post(
        `${this.baseURL}/embeddings`,
        {
          model: model,
          input: input,
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
          timeout: 15000 // 15 секунд
        }
      );

      const embedding = response.data.data?.[0]?.embedding;
      if (!embedding) {
        throw new Error('Invalid embedding response format from OpenRouter');
      }

      return embedding;

    } catch (error) {
      console.error('[OpenRouterService] Error creating embedding:', error);
      // Возвращаем mock embedding при ошибке
      return Array.from({ length: 1536 }, () => Math.random());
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
    const userMessageContent = params.messages.find(m => m.role === 'user')?.content;
    const userMessage = typeof userMessageContent === 'string' ? userMessageContent : '';
    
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
      // OpenAI
      'openai/gpt-4o',
      'openai/gpt-4o-mini',
      'openai/gpt-4-turbo',
      'openai/gpt-4',
      'openai/gpt-3.5-turbo',
      'openai/o1-preview',
      'openai/o1-mini',
      
      // Anthropic
      'anthropic/claude-3.5-sonnet',
      'anthropic/claude-3-opus',
      'anthropic/claude-3-sonnet',
      'anthropic/claude-3-haiku',
      'anthropic/claude-3-haiku-20240307',
      'anthropic/claude-2.1',
      'anthropic/claude-2',
      'anthropic/claude-instant-1.2',
      
      // Google
      'google/gemini-pro-1.5',
      'google/gemini-pro',
      'google/gemini-pro-vision',
      'google/gemma-2-9b-it',
      'google/gemma-7b-it',
      
      // Meta Llama
      'meta-llama/llama-3.1-405b-instruct',
      'meta-llama/llama-3.1-70b-instruct',
      'meta-llama/llama-3.1-8b-instruct',
      'meta-llama/llama-3-70b-instruct',
      'meta-llama/llama-3-8b-instruct',
      'meta-llama/llama-2-70b-chat',
      'meta-llama/llama-2-13b-chat',
      'meta-llama/llama-2-7b-chat',
      
      // Mistral
      'mistralai/mistral-large',
      'mistralai/mistral-medium',
      'mistralai/mistral-small',
      'mistralai/mistral-7b-instruct',
      'mistralai/mixtral-8x7b-instruct',
      'mistralai/mixtral-8x22b-instruct',
      
      // DeepSeek
      'deepseek/deepseek-chat',
      'deepseek/deepseek-coder',
      
      // Cohere
      'cohere/command-r-plus',
      'cohere/command-r',
      'cohere/command',
      'cohere/command-light',
      
      // Perplexity
      'perplexity/llama-3.1-sonar-large-128k-online',
      'perplexity/llama-3.1-sonar-small-128k-online',
      'perplexity/llama-3.1-sonar-large-128k-chat',
      'perplexity/llama-3.1-sonar-small-128k-chat',
      
      // Qwen
      'qwen/qwen-2-72b-instruct',
      'qwen/qwen-2-7b-instruct',
      'qwen/qwen-1.5-72b-chat',
      'qwen/qwen-1.5-32b-chat',
      'qwen/qwen-1.5-14b-chat',
      'qwen/qwen-1.5-7b-chat',
      
      // Other popular models
      'microsoft/wizardlm-2-8x22b',
      'microsoft/wizardlm-2-7b',
      'databricks/dbrx-instruct',
      'nvidia/nemotron-4-340b-instruct',
      'nousresearch/nous-hermes-2-mixtral-8x7b-dpo',
      'nousresearch/nous-hermes-llama2-13b',
      'openchat/openchat-7b',
      'phind/phind-codellama-34b',
      'teknium/openhermes-2.5-mistral-7b',
      'togethercomputer/redpajama-incite-7b-chat',
      'huggingfaceh4/zephyr-7b-beta',
      'jondurbin/airoboros-l2-70b',
      'gryphe/mythomist-7b',
      'undi95/toppy-m-7b',
      'openrouter/auto'
    ];
  }
}

export const openRouterService = new OpenRouterService();
