/**
 * 🗄️ SUPABASE CONFIGURATION
 * Реальная конфигурация Supabase с использованием схем из /db
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Получаем переменные окружения
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_API_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ SUPABASE_URL и SUPABASE_API_KEY должны быть установлены в .env');
  process.exit(1);
}

// Создаем клиент Supabase
export const supabase: SupabaseClient = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: false // для backend не нужно
  },
  db: {
    schema: 'public'
  },
  global: {
    headers: {
      'x-application-name': 'ai-chat-backend'
    }
  }
});

/**
 * 🧠 SMART MEMORY TABLES
 * Интерфейсы для таблиц из smart_memory_schema.sql
 */
export interface MemoryEntry {
  id: string;
  timestamp: number;
  context_hash: string;
  user_query: string;
  query_intent: string;
  query_complexity: number;
  solution_approach: string;
  models_used: string[];
  parameters_used: any;
  success: boolean;
  user_feedback?: 'positive' | 'negative' | 'neutral';
  error_reason?: string;
  actual_solution?: string;
  tags: string[];
  project_context: string;
  tech_stack: string[];
  query_embedding?: number[];
  solution_embedding?: number[];
  created_at: string;
  updated_at: string;
}

export interface LearningPattern {
  pattern_id: string;
  description: string;
  success_rate: number;
  conditions: any;
  solution_template: any;
  last_updated: number;
  usage_count: number;
  created_at: string;
}

export interface AntiPattern {
  id: string;
  query_pattern: string;
  failed_approach: string;
  failed_model?: string;
  failed_parameters?: any;
  working_alternative?: string;
  confidence: number;
  created_at: string;
}

/**
 * 🗂️ PROJECT INDEXING TABLES  
 * Интерфейсы для таблиц из project_indexing_schema.sql
 */
export interface ProjectIndex {
  project_id: string;
  project_name: string;
  root_path: string;
  total_files: number;
  total_lines: number;
  main_language: string;
  tech_stack: string[];
  dependencies: any;
  project_type: string;
  framework: string;
  architecture_pattern: string;
  indexing_status: 'pending' | 'in_progress' | 'completed' | 'error';
  indexing_progress: number;
  last_indexed: number;
  index_version: string;
  project_summary?: string;
  main_features: string[];
  suggested_improvements: string[];
  created_at: string;
  updated_at: string;
}

export interface FileIndex {
  id: string;
  project_id: string;
  file_path: string;
  file_name: string;
  file_type: string;
  file_size: number;
  content: string;
  content_hash: string;
  language: string;
  imports: string[];
  exports: string[];
  functions: string[];
  classes: string[];
  dependencies: string[];
  complexity_score: number;
  lines_of_code: number;
  is_test_file: boolean;
  is_config_file: boolean;
  content_embedding?: number[];
  summary_embedding?: number[];
  last_modified: number;
  indexed_at: number;
  file_summary?: string;
}

/**
 * 🔍 HELPER FUNCTIONS
 * Вспомогательные функции для работы с базой данных
 */
export const db = {
  // Memory operations
  async saveMemoryEntry(entry: Partial<MemoryEntry>): Promise<MemoryEntry | null> {
    const { data, error } = await supabase
      .from('memory_entries')
      .insert(entry)
      .select()
      .single();
    
    if (error) {
      console.error('Error saving memory entry:', error);
      return null;
    }
    
    return data;
  },

  async searchSimilarMemories(query: string, limit = 10): Promise<MemoryEntry[]> {
    const { data, error } = await supabase
      .from('memory_entries')
      .select('*')
      .textSearch('user_query', query)
      .order('timestamp', { ascending: false })
      .limit(limit);
    
    if (error) {
      console.error('Error searching memories:', error);
      return [];
    }
    
    return data || [];
  },

  async getSuccessfulPatterns(intent: string, limit = 5): Promise<any[]> {
    const { data, error } = await supabase
      .rpc('get_successful_patterns', {
        intent_type: intent,
        limit_count: limit
      });
    
    if (error) {
      console.error('Error getting successful patterns:', error);
      return [];
    }
    
    return data || [];
  },

  // Project operations
  async saveProjectIndex(project: Partial<ProjectIndex>): Promise<ProjectIndex | null> {
    const { data, error } = await supabase
      .from('project_indices')
      .upsert(project, { onConflict: 'project_id' })
      .select()
      .single();
    
    if (error) {
      console.error('Error saving project index:', error);
      return null;
    }
    
    return data;
  },

  async getProject(projectId: string): Promise<ProjectIndex | null> {
    const { data, error } = await supabase
      .from('project_indices')
      .select('*')
      .eq('project_id', projectId)
      .single();
    
    if (error) {
      console.error('Error getting project:', error);
      return null;
    }
    
    return data;
  },

  async searchFiles(projectId: string, query: string, limit = 10): Promise<FileIndex[]> {
    const { data, error } = await supabase
      .rpc('search_files_content', {
        project_id_param: projectId,
        search_query: query,
        limit_count: limit
      });
    
    if (error) {
      console.error('Error searching files:', error);
      return [];
    }
    
    return data || [];
  },

  async getProjectStats(projectId: string): Promise<any> {
    const { data, error } = await supabase
      .rpc('get_project_stats', {
        project_id_param: projectId
      });
    
    if (error) {
      console.error('Error getting project stats:', error);
      return null;
    }
    
    return data?.[0] || null;
  }
};

console.log('✅ Supabase configured with database schemas');

export default supabase;