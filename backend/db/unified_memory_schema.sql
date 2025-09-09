-- Схема для Единой Системы Памяти (Unified Memory System)

-- 0. Убедимся, что расширение vector установлено
CREATE EXTENSION IF NOT EXISTS vector;

-- 1. Создание основной таблицы для хранения воспоминаний
CREATE TABLE IF NOT EXISTS public.unified_memory_entries (
    -- Основные идентификаторы
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL,
    timestamp BIGINT NOT NULL,

    -- Данные о запросе
    user_query TEXT NOT NULL,
    query_intent TEXT,

    -- Данные о решении
    solution_approach TEXT,
    actual_solution TEXT,
    models_used JSONB,

    -- Результат и обратная связь
    success BOOLEAN NOT NULL,
    user_feedback TEXT, -- 'positive', 'negative', 'neutral'

    -- Метаданные для фильтрации и анализа
    tags JSONB,
    project_context TEXT,

    -- Векторные представления (могут храниться здесь или только в Qdrant)
    -- Для простоты и целостности данных, можно хранить и здесь.
    query_embedding VECTOR(1536),
    solution_embedding VECTOR(1536),

    -- Временная метка для удобства
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Индексация для ускорения запросов
CREATE INDEX IF NOT EXISTS idx_unified_memory_user_id ON public.unified_memory_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_unified_memory_timestamp ON public.unified_memory_entries(timestamp);

-- 3. Включение Row Level Security (RLS)
-- Это критически важно для мульти-пользовательских приложений, чтобы
-- один пользователь не мог видеть данные другого.
ALTER TABLE public.unified_memory_entries ENABLE ROW LEVEL SECURITY;

-- 4. Политики RLS
-- Пользователи могут видеть только свои собственные записи
CREATE POLICY "Allow user to access their own entries"
ON public.unified_memory_entries
FOR SELECT
USING (auth.uid()::text = user_id);

-- Пользователи могут вставлять только свои собственные записи
CREATE POLICY "Allow user to insert their own entries"
ON public.unified_memory_entries
FOR INSERT
WITH CHECK (auth.uid()::text = user_id);

-- Пользователи могут обновлять только свои собственные записи
CREATE POLICY "Allow user to update their own entries"
ON public.unified_memory_entries
FOR UPDATE
USING (auth.uid()::text = user_id);

-- Комментарии к таблице и колонкам для ясности
COMMENT ON TABLE public.unified_memory_entries IS 'Централизованная таблица для хранения всех взаимодействий и решений в системе памяти.';
COMMENT ON COLUMN public.unified_memory_entries.user_id IS 'Идентификатор пользователя, совершившего запрос.';
COMMENT ON COLUMN public.unified_memory_entries.query_embedding IS 'Векторное представление запроса пользователя.';
COMMENT ON COLUMN public.unified_memory_entries.solution_embedding IS 'Векторное представление найденного решения.';