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
        .from('memories')
        .insert({
          id: entry.id,
          user_id: entry.userId,
          content: entry.content,
          response: entry.response,
          timestamp: entry.timestamp,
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
        .from('memories')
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
        content: item.content,
        response: item.response,
        timestamp: new Date(item.timestamp),
        model: item.model,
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
        .from('memories')
        .select('*')
        .eq('user_id', userId)
        .or(`content.ilike.%${query}%,response.ilike.%${query}%`)
        .order('timestamp', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('[MemoryService] Error searching memories:', error);
        return [];
      }

      return (data || []).map(item => ({
        id: item.id,
        userId: item.user_id,
        content: item.content,
        response: item.response,
        timestamp: new Date(item.timestamp),
        model: item.model,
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
