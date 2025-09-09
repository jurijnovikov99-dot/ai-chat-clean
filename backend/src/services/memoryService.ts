import { supabase } from '../config/supabase';
import { v4 as uuidv4 } from 'uuid';

export interface MemoryEntry {
  id: string;
  userId: string;
  content: string;
  response?: string;
  timestamp: Date;
  model?: string;
  tags?: string[];
}

export class MemoryService {
  async addMemory(entry: MemoryEntry): Promise<void> {
    try {
      console.log(`[MemoryService] Adding memory for user: ${entry.userId}`);
      
      const { error } = await supabase
        .from('memory_entries')
        .insert({
          id: entry.id,
          user_id: entry.userId,
          content: entry.content,
          response: entry.response,
          timestamp: entry.timestamp.getTime(), // Supabase использует BigInt для timestamp
          model: entry.model,
          tags: entry.tags || []
        });

      if (error) {
        console.error('[MemoryService] Error adding memory:', error);
        throw error;
      }

      console.log('[MemoryService] Memory added successfully');
    } catch (error) {
      console.error('[MemoryService] Error in addMemory:', error);
      throw error;
    }
  }

  async getMemories(userId: string, limit: number = 50): Promise<MemoryEntry[]> {
    try {
      console.log(`[MemoryService] Getting memories for user: ${userId}, limit: ${limit}`);
      
      const { data, error } = await supabase
        .from('memory_entries')
        .select('*')
        .eq('user_id', userId)
        .order('timestamp', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('[MemoryService] Error getting memories:', error);
        return [];
      }

      return (data || []).map(item => ({
        id: item.id,
        userId: item.user_id,
        content: item.user_query || item.content, // Используем user_query из новой схемы
        response: item.actual_solution || item.response, // Используем actual_solution из новой схемы
        timestamp: new Date(item.timestamp),
        model: item.models_used?.[0] || item.model, // Используем models_used из новой схемы
        tags: item.tags || []
      }));
    } catch (error) {
      console.error('[MemoryService] Error in getMemories:', error);
      return [];
    }
  }

  async searchSimilarMessages(query: string, userId: string, limit: number = 5): Promise<MemoryEntry[]> {
    try {
      console.log(`[MemoryService] Searching similar messages for: "${query.substring(0, 50)}..."`);
      
      // Простой поиск по содержимому (без эмбеддингов для начала)
      const { data, error } = await supabase
        .from('memory_entries')
        .select('*')
        .eq('user_id', userId)
        .or(`user_query.ilike.%${query}%,actual_solution.ilike.%${query}%`)
        .order('timestamp', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('[MemoryService] Error searching memories:', error);
        return [];
      }

      return (data || []).map(item => ({
        id: item.id,
        userId: item.user_id,
        content: item.user_query,
        response: item.actual_solution,
        timestamp: new Date(item.timestamp),
        model: item.models_used?.[0],
        tags: item.tags || []
      }));
    } catch (error) {
      console.error('[MemoryService] Error in searchSimilarMessages:', error);
      return [];
    }
  }
}

// Singleton instance
export const memoryService = {
  get instance() {
    return new MemoryService();
  }
};
