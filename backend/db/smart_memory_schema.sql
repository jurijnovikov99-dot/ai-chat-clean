-- 🧠 СХЕМА БАЗЫ ДАННЫХ ДЛЯ УМНОЙ ПАМЯТИ АГЕНТА

-- 1. Основная таблица памяти
CREATE TABLE memory_entries (
  id TEXT PRIMARY KEY,
  timestamp BIGINT NOT NULL,
  context_hash TEXT NOT NULL,
  
  -- Входные данные
  user_query TEXT NOT NULL,
  query_intent TEXT NOT NULL,
  query_complexity INTEGER DEFAULT 1,
  
  -- Решение и результат
  solution_approach TEXT NOT NULL,
  models_used TEXT[] DEFAULT '{}',
  parameters_used JSONB DEFAULT '{}',
  
  -- Результат
  success BOOLEAN NOT NULL DEFAULT false,
  user_feedback TEXT CHECK (user_feedback IN ('positive', 'negative', 'neutral')),
  error_reason TEXT,
  actual_solution TEXT,
  
  -- Метаданные
  tags TEXT[] DEFAULT '{}',
  project_context TEXT DEFAULT 'general',
  tech_stack TEXT[] DEFAULT '{}',
  
  -- Эмбеддинги для семантического поиска
  query_embedding vector(1536),
  solution_embedding vector(1536),
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Таблица паттернов обучения
CREATE TABLE learning_patterns (
  pattern_id TEXT PRIMARY KEY,
  description TEXT NOT NULL,
  success_rate DECIMAL(3,2) DEFAULT 0.5,
  conditions JSONB NOT NULL DEFAULT '{}',
  solution_template JSONB NOT NULL DEFAULT '{}',
  last_updated BIGINT NOT NULL,
  usage_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Таблица анти-паттернов (что НЕ работает)
CREATE TABLE anti_patterns (
  id TEXT PRIMARY KEY,
  query_pattern TEXT NOT NULL,
  failed_approach TEXT NOT NULL,
  failed_model TEXT,
  failed_parameters JSONB,
  working_alternative TEXT,
  confidence DECIMAL(3,2) DEFAULT 0.5,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Таблица контекста проектов
CREATE TABLE project_contexts (
  project_id TEXT PRIMARY KEY,
  project_name TEXT NOT NULL,
  tech_stack TEXT[] DEFAULT '{}',
  common_patterns JSONB DEFAULT '{}',
  preferences JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Таблица сессий взаимодействия
CREATE TABLE interaction_sessions (
  session_id TEXT PRIMARY KEY,
  project_context TEXT REFERENCES project_contexts(project_id),
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  ended_at TIMESTAMP WITH TIME ZONE,
  total_queries INTEGER DEFAULT 0,
  success_rate DECIMAL(3,2) DEFAULT 0.0,
  learned_patterns TEXT[] DEFAULT '{}'
);

-- === ИНДЕКСЫ ДЛЯ ПРОИЗВОДИТЕЛЬНОСТИ ===

-- Индекс для поиска по времени
CREATE INDEX idx_memory_entries_timestamp ON memory_entries(timestamp DESC);

-- Индекс для поиска по намерению
CREATE INDEX idx_memory_entries_intent ON memory_entries(query_intent);

-- Индекс для поиска по тегам
CREATE INDEX idx_memory_entries_tags ON memory_entries USING GIN(tags);

-- Индекс для поиска по технологиям
CREATE INDEX idx_memory_entries_tech_stack ON memory_entries USING GIN(tech_stack);

-- Индекс для поиска по контексту проекта
CREATE INDEX idx_memory_entries_project_context ON memory_entries(project_context);

-- Индекс для поиска по успешности
CREATE INDEX idx_memory_entries_success ON memory_entries(success, user_feedback);

-- Индекс для хеша контекста
CREATE INDEX idx_memory_entries_context_hash ON memory_entries(context_hash);

-- === ФУНКЦИИ ДЛЯ ВЕКТОРНОГО ПОИСКА ===

-- Функция поиска похожих записей по эмбеддингам
CREATE OR REPLACE FUNCTION match_memory_entries(
  query_embedding vector(1536),
  match_threshold float DEFAULT 0.7,
  match_count int DEFAULT 10
)
RETURNS TABLE (
  id text,
  user_query text,
  solution_approach text,
  models_used text[],
  success boolean,
  user_feedback text,
  similarity float
)
LANGUAGE sql
AS $
  SELECT
    memory_entries.id,
    memory_entries.user_query,
    memory_entries.solution_approach,
    memory_entries.models_used,
    memory_entries.success,
    memory_entries.user_feedback,
    1 - (memory_entries.query_embedding <=> query_embedding) AS similarity
  FROM memory_entries
  WHERE 1 - (memory_entries.query_embedding <=> query_embedding) > match_threshold
  ORDER BY memory_entries.query_embedding <=> query_embedding
  LIMIT match_count;
$;

-- Функция поиска успешных решений для конкретного намерения
CREATE OR REPLACE FUNCTION get_successful_patterns(
  intent_type text,
  limit_count int DEFAULT 5
)
RETURNS TABLE (
  solution_approach text,
  models_used text[],
  parameters_used jsonb,
  success_rate decimal
)
LANGUAGE sql
AS $
  SELECT 
    solution_approach,
    models_used,
    parameters_used,
    ROUND(
      (COUNT(CASE WHEN success THEN 1 END)::decimal / COUNT(*)::decimal), 2
    ) as success_rate
  FROM memory_entries 
  WHERE query_intent = intent_type
  GROUP BY solution_approach, models_used, parameters_used
  HAVING COUNT(*) >= 2
  ORDER BY success_rate DESC, COUNT(*) DESC
  LIMIT limit_count;
$;

-- Функция обновления статистики успешности
CREATE OR REPLACE FUNCTION update_success_stats()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $
BEGIN
  -- Обновляем общую статистику в learning_patterns
  INSERT INTO learning_patterns (
    pattern_id,
    description,
    success_rate,
    conditions,
    solution_template,
    last_updated,
    usage_count
  )
  VALUES (
    NEW.query_intent || '_' || EXTRACT(EPOCH FROM NOW())::text,
    NEW.query_intent,
    CASE WHEN NEW.success THEN 1.0 ELSE 0.0 END,
    jsonb_build_object(
      'complexity', NEW.query_complexity,
      'tech_stack', NEW.tech_stack,
      'project_context', NEW.project_context
    ),
    jsonb_build_object(
      'approach', NEW.solution_approach,
      'models', NEW.models_used,
      'parameters', NEW.parameters_used
    ),
    EXTRACT(EPOCH FROM NOW())::bigint,
    1
  )
  ON CONFLICT (pattern_id) DO UPDATE SET
    success_rate = (
      (learning_patterns.success_rate * learning_patterns.usage_count + 
       CASE WHEN NEW.success THEN 1.0 ELSE 0.0 END) / 
      (learning_patterns.usage_count + 1)
    ),
    usage_count = learning_patterns.usage_count + 1,
    last_updated = EXTRACT(EPOCH FROM NOW())::bigint;
    
  RETURN NEW;
END;
$;

-- Триггер для автоматического обновления статистики
CREATE TRIGGER trigger_update_success_stats
  AFTER INSERT ON memory_entries
  FOR EACH ROW
  EXECUTE FUNCTION update_success_stats();

-- === ПРЕДСТАВЛЕНИЯ ДЛЯ АНАЛИТИКИ ===

-- Представление: Топ успешных подходов
CREATE VIEW successful_approaches AS
SELECT 
  solution_approach,
  query_intent,
  COUNT(*) as total_uses,
  COUNT(CASE WHEN success THEN 1 END) as successful_uses,
  ROUND(
    (COUNT(CASE WHEN success THEN 1 END)::decimal / COUNT(*)::decimal) * 100, 1
  ) as success_percentage,
  array_agg(DISTINCT unnest(models_used)) as popular_models,
  array_agg(DISTINCT unnest(tech_stack)) as common_tech_stack
FROM memory_entries 
WHERE timestamp > EXTRACT(EPOCH FROM (NOW() - INTERVAL '30 days'))::bigint * 1000
GROUP BY solution_approach, query_intent
HAVING COUNT(*) >= 2
ORDER BY success_percentage DESC, total_uses DESC;

-- Представление: Анализ неудач
CREATE VIEW failure_analysis AS
SELECT 
  query_intent,
  solution_approach,
  COUNT(*) as failure_count,
  array_agg(DISTINCT error_reason) as common_errors,
  array_agg(DISTINCT actual_solution) as working_alternatives,
  array_agg(DISTINCT unnest(models_used)) as failed_models
FROM memory_entries 
WHERE success = false AND timestamp > EXTRACT(EPOCH FROM (NOW() - INTERVAL '30 days'))::bigint * 1000
GROUP BY query_intent, solution_approach
ORDER BY failure_count DESC;

-- Представление: Статистика по проектам
CREATE VIEW project_statistics AS
SELECT 
  project_context,
  COUNT(*) as total_queries,
  COUNT(CASE WHEN success THEN 1 END) as successful_queries,
  ROUND(
    (COUNT(CASE WHEN success THEN 1 END)::decimal / COUNT(*)::decimal) * 100, 1
  ) as project_success_rate,
  array_agg(DISTINCT query_intent) as common_intents,
  array_agg(DISTINCT unnest(tech_stack)) as project_tech_stack
FROM memory_entries 
GROUP BY project_context
ORDER BY total_queries DESC;

-- === ФУНКЦИИ ДЛЯ ОЧИСТКИ СТАРЫХ ДАННЫХ ===

-- Функция очистки старых записей (>3 месяца)
CREATE OR REPLACE FUNCTION cleanup_old_memories()
RETURNS INTEGER
LANGUAGE plpgsql
AS $
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM memory_entries 
  WHERE timestamp < EXTRACT(EPOCH FROM (NOW() - INTERVAL '3 months'))::bigint * 1000
  AND success = false; -- Удаляем только неудачные старые записи
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  
  RETURN deleted_count;
END;
$;

-- === ПОЛИТИКИ БЕЗОПАСНОСТИ (RLS) ===

-- Включаем Row Level Security
ALTER TABLE memory_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE learning_patterns ENABLE ROW LEVEL SECURITY;
ALTER TABLE anti_patterns ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_contexts ENABLE ROW LEVEL SECURITY;

-- Политика: только владелец может видеть свои данные
-- (Если у тебя есть авторизация по user_id, добавь поле user_id и эту политику)
-- CREATE POLICY "Users can view own memories" ON memory_entries
--   FOR ALL USING (auth.uid()::text = user_id);

-- Пока без авторизации - все данные доступны
CREATE POLICY "Allow all operations" ON memory_entries FOR ALL USING (true);
CREATE POLICY "Allow all operations" ON learning_patterns FOR ALL USING (true);  
CREATE POLICY "Allow all operations" ON anti_patterns FOR ALL USING (true);
CREATE POLICY "Allow all operations" ON project_contexts FOR ALL USING (true);

-- === НАСТРОЙКА РАСШИРЕНИЙ ===

-- Включаем расширение для работы с векторами
CREATE EXTENSION IF NOT EXISTS vector;

-- === НАЧАЛЬНЫЕ ДАННЫЕ ===

-- Создаем дефолтный контекст проекта
INSERT INTO project_contexts (project_id, project_name, tech_stack, preferences) VALUES 
('default', 'Default Project', ARRAY['javascript', 'typescript', 'react', 'node.js'], 
 '{"response_style": "concise", "code_style": "modern", "explanation_level": "intermediate"}');

-- === КОММЕНТАРИИ К СХЕМЕ ===

COMMENT ON TABLE memory_entries IS 'Основная таблица для хранения опыта взаимодействий с агентом';
COMMENT ON TABLE learning_patterns IS 'Паттерны обучения - что работает лучше всего';
COMMENT ON TABLE anti_patterns IS 'Анти-паттерны - что НЕ работает и чего избегать';
COMMENT ON TABLE project_contexts IS 'Контексты проектов для персонализации';

COMMENT ON COLUMN memory_entries.query_embedding IS 'Векторное представление запроса для семантического поиска';
COMMENT ON COLUMN memory_entries.solution_embedding IS 'Векторное представление решения';
COMMENT ON COLUMN memory_entries.context_hash IS 'Хеш контекста для быстрой группировки похожих ситуаций';