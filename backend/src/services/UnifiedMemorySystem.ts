/**
 * UnifiedMemorySystem - Единая система управления памятью.
 * 
 * Интегрирует различные источники памяти:
 * - unified_memory (PostgreSQL)
 * - Векторная база данных (Qdrant)
 * 
 * Отвечает за:
 * - Поиск релевантной информации
 * - Сохранение нового опыта
 * - Сжатие и кластеризацию памяти
 * - Предоставление статистики
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { QdrantClient } from '@qdrant/js-client-rest';
import { v4 as uuidv4 } from 'uuid';
import logger from '../utils/logger';
import { FeedbackData } from './FeedbackService';
import { openRouterService } from './openRouterService';
import { supabase } from '../config/supabase';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface UnifiedMemoryEntry {
  id: string;
  userId: string;
  type: string;
  content: string;
  timestamp: Date;
  source: string;
  user_query?: string;
  actual_solution?: string;
  success?: boolean;
  tags?: string[];
}

interface MemoryFragment {
  type: string;
  content: string;
  timestamp: Date;
}

interface TaskStepData {
  userId: string;
  taskId: string;
  stepIndex: number;
  stepData: {
    tool: string;
    args: any;
    result: any;
  };
}

class UnifiedMemorySystem {
  private supabase: SupabaseClient;
  private qdrant: QdrantClient;
  private collectionName: string;
  private isInitialized = false;

  constructor() {
    this.supabase = supabase;
    this.qdrant = new QdrantClient({ url: process.env.QDRANT_URL || 'http://localhost:6333' });
    this.collectionName = 'unified_memory'; 
  }

  /**
   * Инициализирует систему: проверяет и создает коллекцию в Qdrant.
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      const collections = await this.qdrant.getCollections();
      const collectionExists = collections.collections.some(c => c.name === this.collectionName);

      if (!collectionExists) {
        console.log(`[UnifiedMemorySystem] Collection '${this.collectionName}' not found. Creating...`);
        await this.qdrant.createCollection(this.collectionName, {
          vectors: {
            size: 1536,
            distance: 'Cosine',
          },
        });
        console.log(`[UnifiedMemorySystem] Collection '${this.collectionName}' created.`);
      }
      this.isInitialized = true;
    } catch (error) {
      console.error('[UnifiedMemorySystem] Failed to initialize Qdrant collection:', error);
      throw error;
    }
  }

  private async getEmbedding(text: string): Promise<number[]> {
    const response = await openai.embeddings.create({
      model: 'text-embedding-ada-002',
      input: text,
    });
    return response.data[0].embedding;
  }

  async retrieveContext(userId: string, query: string): Promise<string> {
    try {
      const embedding = await this.getEmbedding(query);
      
      const searchResult = await this.qdrant.search(this.collectionName, {
        vector: embedding,
        limit: 3,
        filter: {
          must: [
            {
              key: 'user_id',
              match: {
                value: userId,
              },
            },
          ],
        },
      });

      const memoryIds = searchResult.map((result) => result.id);

      if (memoryIds.length === 0) {
        return '';
      }

      const { data, error } = await this.supabase
        .from('unified_memory')
        .select('*')
        .in('id', memoryIds);

      if (error) {
        console.error('[UnifiedMemory] ❌ Ошибка получения деталей из Supabase:', error);
        return '';
      }

      if (data.length === 0) {
        return '';
      }

      let context = 'КОНТЕКСТ ИЗ ПРЕДЫДУЩЕГО ОПЫТА:\n';
      data.forEach((mem, index) => {
        context += `\n--- Пример ${index + 1} ---\n`;
        context += `ЗАПРОС: ${mem.user_query}\n`;
        context += `РЕШЕНИЕ: ${mem.actual_solution}\n`;
        context += `РЕЗУЛЬТАТ: ${mem.success ? 'Успешно' : 'Неудачно'}\n`;
      });

      return context;
    } catch (error) {
      console.error('[UnifiedMemory] ❌ Ошибка получения контекста:', error);
      return '';
    }
  }

  /**
   * Ищет релевантные записи в векторной базе данных.
   */
  private async searchVectors(userId: string, query: string, limit: number): Promise<UnifiedMemoryEntry[]> {
    const embedding = await openRouterService.createEmbedding(query, 'text-embedding-ada-002');
    
    const searchResult = await this.qdrant.search(this.collectionName, {
      vector: embedding,
      limit,
      filter: {
        must: [
          {
            key: 'user_id',
            match: {
              value: userId,
            },
          },
        ],
      },
    });

    const memoryIds = searchResult.map((result) => result.id);

    if (memoryIds.length === 0) {
      return [];
    }

    const { data, error } = await this.supabase
      .from('unified_memory')
      .select('*')
      .in('id', memoryIds);

    if (error) {
      console.error('[UnifiedMemory] ❌ Ошибка получения деталей из Supabase:', error);
      return [];
    }

    return data as UnifiedMemoryEntry[];
  }

  /**
   * Ищет релевантную информацию в памяти.
   */
  async search(userId: string, query: string, limit: number = 10): Promise<{ relevantMemories: UnifiedMemoryEntry[], sources: string[] }> {
    const results: { relevantMemories: UnifiedMemoryEntry[], sources: string[] } = {
      relevantMemories: [],
      sources: [],
    };

    // Шаг 1: Поиск в векторной базе данных (Qdrant)
    try {
      const vectorResults = await this.searchVectors(userId, query, limit);
      results.relevantMemories.push(...vectorResults);
      results.sources.push('qdrant');
      console.log(`[UnifiedMemory] ✅ Векторный поиск: ${vectorResults.length} результатов`);
    } catch (error) {
      console.error('[UnifiedMemory] ❌ Ошибка векторного поиска:', error);
    }

    return results;
  }

  /**
   * Сохраняет запись в системе памяти.
   */
  async save(entry: Partial<UnifiedMemoryEntry>): Promise<void> {
    try {
      const timestamp = entry.timestamp || new Date();
      const fullEntry: UnifiedMemoryEntry = {
        id: entry.id || uuidv4(),
        userId: entry.userId || 'unknown',
        type: entry.type || 'unknown',
        content: entry.content || '',
        timestamp,
        source: entry.source || 'unknown',
        user_query: entry.user_query || '',
        actual_solution: entry.actual_solution || '',
        success: entry.success || false,
        tags: entry.tags || [],
      };

      const embeddingText = `${fullEntry.user_query} ${fullEntry.actual_solution}`;
      const embedding = await this.getEmbedding(embeddingText);

      const { error: supabaseError } = await this.supabase
        .from('unified_memory')
        .insert([{
          id: fullEntry.id,
          user_id: fullEntry.userId,
          type: fullEntry.type,
          content: fullEntry.content,
          created_at: fullEntry.timestamp.toISOString(),
          source: fullEntry.source,
          user_query: fullEntry.user_query,
          actual_solution: fullEntry.actual_solution,
          success: fullEntry.success,
          tags: fullEntry.tags,
        }]);

      if (supabaseError) {
        console.error('[UnifiedMemory] ❌ Ошибка сохранения в Supabase:', supabaseError);
        throw new Error('Failed to save memory to Supabase');
      }

      await this.qdrant.upsert(this.collectionName, {
        wait: true,
        points: [
          {
            id: fullEntry.id,
            vector: embedding,
            payload: {
              user_id: fullEntry.userId,
              created_at: fullEntry.timestamp.toISOString(),
              tags: entry.tags,
              source: 'unified_memory'
            },
          },
        ],
      });
    
      console.log(`[UnifiedMemory] ✅ Память ${fullEntry.id} успешно сохранена.`);
    } catch (error) {
      console.error('[UnifiedMemory] ❌ Ошибка сохранения памяти:', error);
      throw error;
    }
  }
 
  /**
   * Получает историю записей для пользователя.
   */
  async getHistory(userId: string, limit: number = 50): Promise<UnifiedMemoryEntry[]> {
    const { data, error } = await this.supabase
      .from('unified_memory')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('[UnifiedMemory] ❌ Ошибка получения истории из Supabase:', error);
      return [];
    }

    return data as UnifiedMemoryEntry[];
  }
 
  /**
   * Создает кластеры похожих воспоминаний.
   */
  async createMemoryClusters(userId: string): Promise<any[]> {
    console.log(`[UnifiedMemory] 🧠 Создание кластеров для пользователя ${userId}...`);
    
    const similarMemories = await this.search(userId, 'общие темы', 50); // Найти разнообразные воспоминания

    if (similarMemories.relevantMemories.length === 0) {
      console.log('[UnifiedMemory] 🤷‍♂️ Недостаточно воспоминаний для кластеризации.');
      return [];
    }

    let summary = 'Кластеризация воспоминаний:\n';
    similarMemories.relevantMemories.forEach((mem, index) => {
      summary += `${index + 1}. ${mem.user_query}\n`;
    });

    console.log('[UnifiedMemory] ✨ Кластеризация завершена.');
    return [{ clusterId: 'cluster_1', summary, count: similarMemories.relevantMemories.length }];
  }

  async saveMemory(userId: string, memory: MemoryFragment) {
    try {
      const embeddingText = `[${memory.type}] ${memory.content}`;
      const embedding = await this.getEmbedding(embeddingText);

      const fullEntry: Partial<UnifiedMemoryEntry> = {
        userId: userId,
        type: memory.type,
        content: memory.content,
        timestamp: memory.timestamp,
        source: 'agent_memory',
        user_query: memory.content,
        actual_solution: 'N/A',
        success: true,
        tags: ['agent_generated'],
      };

      await this.save(fullEntry);

      console.log(`[UnifiedMemory] ✅ Память сохранена.`);

    } catch (error) {
      console.error('[UnifiedMemory] ❌ Ошибка сохранения памяти:', error);
    }
  }

  async saveFeedback(data: FeedbackData) {
    try {
      const { error } = await this.supabase
        .from('feedback')
        .insert([data]);
      if (error) throw error;
    } catch (error) {
      logger.error('Error saving feedback to Supabase:', error);
    }
  }

  async updateMessageFeedback(messageId: string, userId: string, feedback: 'positive' | 'negative') {
    try {
      const { data, error } = await this.supabase
        .from('unified_memory')
        .update({ user_feedback: feedback })
        .eq('id', messageId)
        .eq('user_id', userId)
        .select();

      if (error) {
        logger.error(`Error updating feedback for message ${messageId}:`, error);
        throw error;
      }

      if (data && data.length > 0) {
        logger.info(`Feedback for message ${messageId} updated to ${feedback}.`);
      } else {
        logger.warn(`Message with id ${messageId} for user ${userId} not found for feedback update.`);
      }
    } catch (error) {
      logger.error('Exception in updateMessageFeedback:', error);
      throw error;
    }
  }

  async saveTaskStep(data: TaskStepData) {
    try {
      const { error } = await this.supabase
        .from('task_steps')
        .insert([data]);
      if (error) throw error;
    } catch (error) {
      logger.error('Error saving task step to Supabase:', error);
    }
  }

  async summarize(memories: UnifiedMemoryEntry[]): Promise<string> {
    if (memories.length === 0) {
      return 'Нет доступных воспоминаний для обобщения.';
    }

    let summary = 'Вот краткое изложение последних действий:\n';
    memories.forEach((mem, index) => {
      summary += `${index + 1}. ${mem.user_query}\n`;
    });

    return summary;
  }

  async compressAndStore(userId: string, memories: UnifiedMemoryEntry[]): Promise<void> {
    try {
      const compressedSummary = await this.summarize(memories);
      const compressedEntry: Partial<UnifiedMemoryEntry> = {
        userId,
        type: 'compressed_memory',
        content: compressedSummary,
        timestamp: new Date(),
        source: 'compression_service',
      };
      await this.save(compressedEntry);
    } catch (error) {
      console.error('[UnifiedMemory] ❌ Ошибка сжатия памяти:', error);
    }
  }
}

export const unifiedMemorySystem = new UnifiedMemorySystem();