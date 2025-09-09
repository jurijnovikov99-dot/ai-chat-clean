-- 🗂️ СХЕМА БАЗЫ ДАННЫХ ДЛЯ ИНДЕКСАЦИИ ПРОЕКТОВ

-- 1. Таблица индексов проектов
CREATE TABLE project_indices (
  project_id TEXT PRIMARY KEY,
  project_name TEXT NOT NULL,
  root_path TEXT NOT NULL,
  
  -- Статистика проекта
  total_files INTEGER DEFAULT 0,
  total_lines INTEGER DEFAULT 0,
  main_language TEXT DEFAULT 'unknown',
  tech_stack TEXT[] DEFAULT '{}',
  dependencies JSONB DEFAULT '{}',
  
  -- Архитектурный анализ
  project_type TEXT DEFAULT 'unknown',
  framework TEXT DEFAULT 'None',
  architecture_pattern TEXT DEFAULT 'Unknown',
  
  -- Статус индексации
  indexing_status TEXT CHECK (indexing_status IN ('pending', 'in_progress', 'completed', 'error')) DEFAULT 'pending',
  indexing_progress INTEGER DEFAULT 0 CHECK (indexing_progress >= 0 AND indexing_progress <= 100),
  last_indexed BIGINT NOT NULL,
  index_version TEXT DEFAULT '1.0',
  
  -- AI-анализ проекта
  project_summary TEXT,
  main_features TEXT[],
  suggested_improvements TEXT[],
  
  -- Метаданные
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Таблица индексов файлов
CREATE TABLE file_indices (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES project_indices(project_id) ON DELETE CASCADE,
  file_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  content TEXT NOT NULL,
  content_hash TEXT NOT NULL,
  
  -- Метаданные кода
  language TEXT NOT NULL,
  imports TEXT[] DEFAULT '{}',
  exports TEXT[] DEFAULT '{}',
  functions TEXT[] DEFAULT '{}',
  classes TEXT[] DEFAULT '{}',
  dependencies TEXT[] DEFAULT '{}',
  
  -- Структурный анализ
  complexity_score INTEGER DEFAULT 1 CHECK (complexity_score >= 1 AND complexity_score <= 10),
  lines_of_code INTEGER DEFAULT 0,
  is_test_file BOOLEAN DEFAULT false,
  is_config_file BOOLEAN DEFAULT false,
  
  -- Эмбеддинги для семантического поиска
  content_embedding vector(1536),
  summary_embedding vector(1536),
  
  -- Метаданные
  last_modified BIGINT NOT NULL,
  indexed_at BIGINT NOT NULL,
  file_summary TEXT,
  
  -- Уникальность файла в проекте
  UNIQUE(project_id, file_path)
);

-- 3. Таблица связей между файлами (imports/dependencies)
CREATE TABLE file_dependencies (
  id SERIAL PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES project_indices(project_id) ON DELETE CASCADE,
  source_file_id TEXT NOT NULL REFERENCES file_indices(id) ON DELETE CASCADE,
  target_file_path TEXT NOT NULL,
  dependency_type TEXT NOT NULL CHECK (dependency_type IN ('import', 'require', 'include', 'extends', 'implements')),
  is_external BOOLEAN DEFAULT false, -- внешняя зависимость или внутренняя
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  UNIQUE(source_file_id, target_file_path, dependency_type)
);

-- 4. Таблица функций и классов (детализированный анализ)
CREATE TABLE code_symbols (
  id SERIAL PRIMARY KEY,
  file_id TEXT NOT NULL REFERENCES file_indices(id) ON DELETE CASCADE,
  project_id TEXT NOT NULL REFERENCES project_indices(project_id) ON DELETE CASCADE,
  
  symbol_name TEXT NOT NULL,
  symbol_type TEXT NOT NULL CHECK (symbol_type IN ('function', 'class', 'method', 'variable', 'constant', 'interface', 'type')),
  symbol_signature TEXT, -- полная сигнатура функции/класса
  
  -- Позиция в файле
  start_line INTEGER,
  end_line INTEGER,
  
  -- Метаданные
  visibility TEXT CHECK (visibility IN ('public', 'private', 'protected', 'internal')),
  is_async BOOLEAN DEFAULT false,
  is_static BOOLEAN DEFAULT false,
  is_abstract BOOLEAN DEFAULT false,
  
  -- Описание (AI-генерируемое)
  description TEXT,
  parameters JSONB, -- параметры функции
  return_type TEXT,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Таблица истории изменений проекта
CREATE TABLE project_changes (
  id SERIAL PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES project_indices(project_id) ON DELETE CASCADE,
  
  change_type TEXT NOT NULL CHECK (change_type IN ('file_added', 'file_modified', 'file_deleted', 'dependency_added', 'dependency_removed')),
  file_path TEXT,
  old_content_hash TEXT,
  new_content_hash TEXT,
  
  -- Описание изменения
  change_description TEXT,
  lines_added INTEGER DEFAULT 0,
  lines_removed INTEGER DEFAULT 0,
  
  -- Метаданные
  changed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  detected_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Таблица workspace сессий (активные проекты)
CREATE TABLE workspace_sessions (
  session_id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES project_indices(project_id) ON DELETE CASCADE,
  
  -- Состояние workspace
  active_files TEXT[] DEFAULT '{}', -- открытые файлы
  current_file TEXT, -- текущий активный файл
  search_history TEXT[] DEFAULT '{}',
  
  -- Статистика работы
  queries_count INTEGER DEFAULT 0,
  files_viewed INTEGER DEFAULT 0,
  code_generated INTEGER DEFAULT 0,
  
  -- Метаданные
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_activity TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  ended_at TIMESTAMP WITH TIME ZONE
);

-- === ИНДЕКСЫ ДЛЯ ПРОИЗВОДИТЕЛЬНОСТИ ===

-- Основные индексы для project_indices
CREATE INDEX idx_project_indices_name ON project_indices(project_name);
CREATE INDEX idx_project_indices_status ON project_indices(indexing_status);
CREATE INDEX idx_project_indices_language ON project_indices(main_language);
CREATE INDEX idx_project_indices_type ON project_indices(project_type);

-- Основные индексы для file_indices  
CREATE INDEX idx_file_indices_project ON file_indices(project_id);
CREATE INDEX idx_file_indices_language ON file_indices(language);
CREATE INDEX idx_file_indices_type ON file_indices(file_type);
CREATE INDEX idx_file_indices_name ON file_indices(file_name);
CREATE INDEX idx_file_indices_path ON file_indices(file_path);
CREATE INDEX idx_file_indices_size ON file_indices(file_size);
CREATE INDEX idx_file_indices_modified ON file_indices(last_modified DESC);

-- Индексы для поиска по коду
CREATE INDEX idx_file_indices_functions ON file_indices USING GIN(functions);
CREATE INDEX idx_file_indices_classes ON file_indices USING GIN(classes);
CREATE INDEX idx_file_indices_imports ON file_indices USING GIN(imports);
CREATE INDEX idx_file_indices_exports ON file_indices USING GIN(exports);

-- Полнотекстовый поиск
CREATE INDEX idx_file_indices_content_search ON file_indices USING GIN(to_tsvector('english', content));

-- Индексы для связей
CREATE INDEX idx_file_dependencies_source ON file_dependencies(source_file_id);
CREATE INDEX idx_file_dependencies_target ON file_dependencies(target_file_path);
CREATE INDEX idx_file_dependencies_type ON file_dependencies(dependency_type);

-- Индексы для символов кода
CREATE INDEX idx_code_symbols_file ON code_symbols(file_id);
CREATE INDEX idx_code_symbols_name ON code_symbols(symbol_name);
CREATE INDEX idx_code_symbols_type ON code_symbols(symbol_type);

-- === ФУНКЦИИ ДЛЯ РАБОТЫ С ИНДЕКСОМ ===

-- Функция поиска файлов по содержимому
CREATE OR REPLACE FUNCTION search_files_content(
  project_id_param TEXT,
  search_query TEXT,
  limit_count INTEGER DEFAULT 10
)
RETURNS TABLE (
  file_path TEXT,
  file_name TEXT,
  language TEXT,
  relevance REAL
)
LANGUAGE sql
AS $$
  SELECT 
    fi.file_path,
    fi.file_name,
    fi.language,
    ts_rank(to_tsvector('english', fi.content), plainto_tsquery('english', search_query)) as relevance
  FROM file_indices fi
  WHERE fi.project_id = project_id_param
    AND to_tsvector('english', fi.content) @@ plainto_tsquery('english', search_query)
  ORDER BY relevance DESC
  LIMIT limit_count;
$$;

-- Функция поиска символов (функций/классов)
CREATE OR REPLACE FUNCTION search_code_symbols(
  project_id_param TEXT,
  symbol_name_param TEXT,
  symbol_type_param TEXT DEFAULT NULL
)
RETURNS TABLE (
  file_path TEXT,
  symbol_name TEXT,
  symbol_type TEXT,
  symbol_signature TEXT,
  start_line INTEGER
)
LANGUAGE sql
AS $$
  SELECT 
    fi.file_path,
    cs.symbol_name,
    cs.symbol_type,
    cs.symbol_signature,
    cs.start_line
  FROM code_symbols cs
  JOIN file_indices fi ON cs.file_id = fi.id
  WHERE cs.project_id = project_id_param
    AND cs.symbol_name ILIKE '%' || symbol_name_param || '%'
    AND (symbol_type_param IS NULL OR cs.symbol_type = symbol_type_param)
  ORDER BY 
    CASE WHEN cs.symbol_name = symbol_name_param THEN 1 ELSE 2 END,
    cs.symbol_name;
$$;

-- Функция получения зависимостей файла
CREATE OR REPLACE FUNCTION get_file_dependencies(
  file_id_param TEXT,
  include_external BOOLEAN DEFAULT true
)
RETURNS TABLE (
  target_file_path TEXT,
  dependency_type TEXT,
  is_external BOOLEAN,
  target_file_exists BOOLEAN
)
LANGUAGE sql
AS $$
  SELECT 
    fd.target_file_path,
    fd.dependency_type,
    fd.is_external,
    EXISTS(
      SELECT 1 FROM file_indices fi2 
      WHERE fi2.project_id = fd.project_id 
        AND fi2.file_path = fd.target_file_path
    ) as target_file_exists
  FROM file_dependencies fd
  WHERE fd.source_file_id = file_id_param
    AND (include_external OR NOT fd.is_external)
  ORDER BY fd.dependency_type, fd.target_file_path;
$$;

-- Функция получения статистики проекта
CREATE OR REPLACE FUNCTION get_project_stats(project_id_param TEXT)
RETURNS TABLE (
  total_files BIGINT,
  total_lines BIGINT,
  languages_count BIGINT,
  functions_count BIGINT,
  classes_count BIGINT,
  test_files_count BIGINT,
  avg_complexity NUMERIC
)
LANGUAGE sql
AS $$
  SELECT 
    COUNT(*) as total_files,
    SUM(lines_of_code) as total_lines,
    COUNT(DISTINCT language) as languages_count,
    SUM(array_length(functions, 1)) as functions_count,
    SUM(array_length(classes, 1)) as classes_count,
    COUNT(*) FILTER (WHERE is_test_file) as test_files_count,
    ROUND(AVG(complexity_score), 2) as avg_complexity
  FROM file_indices
  WHERE project_id = project_id_param;
$$;

-- Функция поиска похожих файлов (по эмбеддингам)
CREATE OR REPLACE FUNCTION find_similar_files(
  query_embedding vector(1536),
  project_id_param TEXT,
  similarity_threshold FLOAT DEFAULT 0.7,
  limit_count INTEGER DEFAULT 10
)
RETURNS TABLE (
  file_path TEXT,
  file_name TEXT,
  language TEXT,
  similarity FLOAT
)
LANGUAGE sql
AS $
  SELECT 
    fi.file_path,
    fi.file_name,
    fi.language,
    1 - (fi.content_embedding <=> query_embedding) as similarity
  FROM file_indices fi
  WHERE fi.project_id = project_id_param
    AND fi.content_embedding IS NOT NULL
    AND 1 - (fi.content_embedding <=> query_embedding) > similarity_threshold
  ORDER BY fi.content_embedding <=> query_embedding
  LIMIT limit_count;
$;

-- === ТРИГГЕРЫ ДЛЯ АВТОМАТИЧЕСКОГО ОБНОВЛЕНИЯ ===

-- Триггер обновления статистики проекта при изменении файлов
CREATE OR REPLACE FUNCTION update_project_stats()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $
BEGIN
  IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
    -- Обновляем статистику проекта
    UPDATE project_indices SET
      total_files = (
        SELECT COUNT(*) FROM file_indices WHERE project_id = NEW.project_id
      ),
      total_lines = (
        SELECT COALESCE(SUM(lines_of_code), 0) FROM file_indices WHERE project_id = NEW.project_id
      ),
      main_language = (
        SELECT language 
        FROM file_indices 
        WHERE project_id = NEW.project_id 
        GROUP BY language 
        ORDER BY COUNT(*) DESC 
        LIMIT 1
      ),
      updated_at = NOW()
    WHERE project_id = NEW.project_id;
    
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    -- Обновляем статистику после удаления
    UPDATE project_indices SET
      total_files = (
        SELECT COUNT(*) FROM file_indices WHERE project_id = OLD.project_id
      ),
      total_lines = (
        SELECT COALESCE(SUM(lines_of_code), 0) FROM file_indices WHERE project_id = OLD.project_id
      ),
      updated_at = NOW()
    WHERE project_id = OLD.project_id;
    
    RETURN OLD;
  END IF;
  
  RETURN NULL;
END;
$;

-- Применяем триггер к таблице file_indices
CREATE TRIGGER trigger_update_project_stats
  AFTER INSERT OR UPDATE OR DELETE ON file_indices
  FOR EACH ROW
  EXECUTE FUNCTION update_project_stats();

-- Триггер для логирования изменений файлов
CREATE OR REPLACE FUNCTION log_file_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO project_changes (
      project_id, 
      change_type, 
      file_path, 
      new_content_hash,
      change_description,
      lines_added
    ) VALUES (
      NEW.project_id,
      'file_added',
      NEW.file_path,
      NEW.content_hash,
      'File added: ' || NEW.file_name,
      NEW.lines_of_code
    );
    RETURN NEW;
    
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.content_hash != NEW.content_hash THEN
      INSERT INTO project_changes (
        project_id,
        change_type,
        file_path,
        old_content_hash,
        new_content_hash,
        change_description,
        lines_added,
        lines_removed
      ) VALUES (
        NEW.project_id,
        'file_modified',
        NEW.file_path,
        OLD.content_hash,
        NEW.content_hash,
        'File modified: ' || NEW.file_name,
        GREATEST(0, NEW.lines_of_code - OLD.lines_of_code),
        GREATEST(0, OLD.lines_of_code - NEW.lines_of_code)
      );
    END IF;
    RETURN NEW;
    
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO project_changes (
      project_id,
      change_type,
      file_path,
      old_content_hash,
      change_description,
      lines_removed
    ) VALUES (
      OLD.project_id,
      'file_deleted',
      OLD.file_path,
      OLD.content_hash,
      'File deleted: ' || OLD.file_name,
      OLD.lines_of_code
    );
    RETURN OLD;
  END IF;
  
  RETURN NULL;
END;
$;

-- Применяем триггер логирования
CREATE TRIGGER trigger_log_file_changes
  AFTER INSERT OR UPDATE OR DELETE ON file_indices
  FOR EACH ROW
  EXECUTE FUNCTION log_file_changes();

-- === ПРЕДСТАВЛЕНИЯ ДЛЯ УДОБНОГО ДОСТУПА ===

-- Представление: Детальная информация о проектах
CREATE VIEW project_details AS
SELECT 
  pi.*,
  COALESCE(stats.languages_json, '{}') as languages_distribution,
  COALESCE(stats.avg_complexity, 0) as average_complexity,
  COALESCE(stats.test_coverage, 0) as test_coverage_percent
FROM project_indices pi
LEFT JOIN (
  SELECT 
    project_id,
    jsonb_object_agg(language, file_count) as languages_json,
    ROUND(AVG(complexity_score), 2) as avg_complexity,
    ROUND(
      (COUNT(*) FILTER (WHERE is_test_file)::decimal / COUNT(*)::decimal) * 100, 1
    ) as test_coverage
  FROM file_indices 
  GROUP BY project_id
) stats ON pi.project_id = stats.project_id;

-- Представление: Файлы с дополнительной информацией
CREATE VIEW file_details AS
SELECT 
  fi.*,
  pi.project_name,
  COALESCE(deps.dependency_count, 0) as dependency_count,
  COALESCE(symbols.symbol_count, 0) as symbol_count,
  CASE 
    WHEN fi.complexity_score <= 3 THEN 'Low'
    WHEN fi.complexity_score <= 7 THEN 'Medium'
    ELSE 'High'
  END as complexity_level
FROM file_indices fi
JOIN project_indices pi ON fi.project_id = pi.project_id
LEFT JOIN (
  SELECT source_file_id, COUNT(*) as dependency_count
  FROM file_dependencies
  GROUP BY source_file_id
) deps ON fi.id = deps.source_file_id
LEFT JOIN (
  SELECT file_id, COUNT(*) as symbol_count
  FROM code_symbols
  GROUP BY file_id
) symbols ON fi.id = symbols.file_id;

-- Представление: Архитектурный анализ
CREATE VIEW architecture_analysis AS
SELECT 
  pi.project_id,
  pi.project_name,
  pi.architecture_pattern,
  COUNT(DISTINCT fi.language) as languages_used,
  COUNT(fi.*) as total_files,
  SUM(fi.lines_of_code) as total_lines,
  
  -- Распределение по типам файлов
  COUNT(*) FILTER (WHERE fi.is_test_file) as test_files,
  COUNT(*) FILTER (WHERE fi.is_config_file) as config_files,
  COUNT(*) FILTER (WHERE NOT fi.is_test_file AND NOT fi.is_config_file) as source_files,
  
  -- Анализ сложности
  ROUND(AVG(fi.complexity_score), 2) as avg_complexity,
  COUNT(*) FILTER (WHERE fi.complexity_score > 7) as high_complexity_files,
  
  -- Анализ зависимостей
  COUNT(DISTINCT deps.target_file_path) FILTER (WHERE deps.is_external) as external_dependencies,
  COUNT(DISTINCT deps.target_file_path) FILTER (WHERE NOT deps.is_external) as internal_dependencies
  
FROM project_indices pi
LEFT JOIN file_indices fi ON pi.project_id = fi.project_id
LEFT JOIN file_dependencies deps ON fi.id = deps.source_file_id
GROUP BY pi.project_id, pi.project_name, pi.architecture_pattern;

-- === ФУНКЦИИ ОБСЛУЖИВАНИЯ ===

-- Функция переиндексации проекта
CREATE OR REPLACE FUNCTION reindex_project(project_id_param TEXT)
RETURNS TEXT
LANGUAGE plpgsql
AS $
BEGIN
  -- Помечаем проект как переиндексируемый
  UPDATE project_indices 
  SET indexing_status = 'pending', indexing_progress = 0, updated_at = NOW()
  WHERE project_id = project_id_param;
  
  IF NOT FOUND THEN
    RETURN 'Project not found';
  END IF;
  
  RETURN 'Project marked for reindexing';
END;
$;

-- Функция очистки устаревших данных
CREATE OR REPLACE FUNCTION cleanup_old_project_data(days_old INTEGER DEFAULT 90)
RETURNS INTEGER
LANGUAGE plpgsql
AS $
DECLARE
  deleted_count INTEGER;
BEGIN
  -- Удаляем изменения старше указанного периода
  DELETE FROM project_changes 
  WHERE changed_at < NOW() - INTERVAL '1 day' * days_old;
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  
  -- Удаляем завершенные сессии старше 30 дней
  DELETE FROM workspace_sessions 
  WHERE ended_at IS NOT NULL 
    AND ended_at < NOW() - INTERVAL '30 days';
  
  RETURN deleted_count;
END;
$;

-- Функция получения рекомендаций по улучшению проекта
CREATE OR REPLACE FUNCTION get_project_recommendations(project_id_param TEXT)
RETURNS TABLE (
  recommendation_type TEXT,
  description TEXT,
  priority TEXT,
  affected_files INTEGER
)
LANGUAGE sql
AS $
  -- Файлы с высокой сложностью
  SELECT 
    'high_complexity' as recommendation_type,
    'Consider refactoring files with high complexity (>7)' as description,
    'high' as priority,
    COUNT(*)::INTEGER as affected_files
  FROM file_indices 
  WHERE project_id = project_id_param AND complexity_score > 7
  HAVING COUNT(*) > 0
  
  UNION ALL
  
  -- Отсутствие тестов
  SELECT 
    'missing_tests' as recommendation_type,
    'Add test coverage - currently ' || 
    ROUND((COUNT(*) FILTER (WHERE is_test_file)::decimal / COUNT(*)::decimal) * 100, 1)::TEXT || 
    '% coverage' as description,
    CASE 
      WHEN COUNT(*) FILTER (WHERE is_test_file)::decimal / COUNT(*)::decimal < 0.3 THEN 'high'
      WHEN COUNT(*) FILTER (WHERE is_test_file)::decimal / COUNT(*)::decimal < 0.5 THEN 'medium'
      ELSE 'low'
    END as priority,
    COUNT(*) FILTER (WHERE NOT is_test_file)::INTEGER as affected_files
  FROM file_indices 
  WHERE project_id = project_id_param
  HAVING COUNT(*) > 0
  
  UNION ALL
  
  -- Большие файлы
  SELECT 
    'large_files' as recommendation_type,
    'Consider splitting large files (>1000 lines)' as description,
    'medium' as priority,
    COUNT(*)::INTEGER as affected_files
  FROM file_indices 
  WHERE project_id = project_id_param AND lines_of_code > 1000
  HAVING COUNT(*) > 0;
$;

-- === ПОЛИТИКИ БЕЗОПАСНОСТИ ===

-- Включаем Row Level Security
ALTER TABLE project_indices ENABLE ROW LEVEL SECURITY;
ALTER TABLE file_indices ENABLE ROW LEVEL SECURITY;
ALTER TABLE file_dependencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE code_symbols ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_changes ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_sessions ENABLE ROW LEVEL SECURITY;

-- Пока разрешаем все операции (для персонального использования)
CREATE POLICY "Allow all operations on project_indices" ON project_indices FOR ALL USING (true);
CREATE POLICY "Allow all operations on file_indices" ON file_indices FOR ALL USING (true);
CREATE POLICY "Allow all operations on file_dependencies" ON file_dependencies FOR ALL USING (true);
CREATE POLICY "Allow all operations on code_symbols" ON code_symbols FOR ALL USING (true);
CREATE POLICY "Allow all operations on project_changes" ON project_changes FOR ALL USING (true);
CREATE POLICY "Allow all operations on workspace_sessions" ON workspace_sessions FOR ALL USING (true);

-- === НАЧАЛЬНЫЕ ДАННЫЕ ===

-- Создаем тестовый проект для демонстрации
INSERT INTO project_indices (
  project_id,
  project_name,
  root_path,
  project_type,
  framework,
  indexing_status,
  last_indexed
) VALUES (
  'demo_project_001',
  'Demo Project',
  '/path/to/demo/project',
  'web-app',
  'React',
  'completed',
  EXTRACT(EPOCH FROM NOW())::bigint * 1000
);

-- === КОММЕНТАРИИ К СХЕМЕ ===

COMMENT ON TABLE project_indices IS 'Основная таблица с индексами проектов';
COMMENT ON TABLE file_indices IS 'Детальная информация о каждом файле в проекте';
COMMENT ON TABLE file_dependencies IS 'Граф зависимостей между файлами';
COMMENT ON TABLE code_symbols IS 'Индекс всех функций, классов и символов в коде';
COMMENT ON TABLE project_changes IS 'История изменений в проекте';
COMMENT ON TABLE workspace_sessions IS 'Активные сессии работы с проектами';

COMMENT ON COLUMN file_indices.content_embedding IS 'Векторное представление содержимого файла для семантического поиска';
COMMENT ON COLUMN file_indices.complexity_score IS 'Оценка сложности кода от 1 до 10';
COMMENT ON COLUMN project_indices.indexing_progress IS 'Прогресс индексации в процентах (0-100)';

-- === НАСТРОЙКА РАСШИРЕНИЙ ===

-- Включаем расширение для работы с векторами (если еще не включено)
CREATE EXTENSION IF NOT EXISTS vector;

-- Включаем расширение для полнотекстового поиска
CREATE EXTENSION IF NOT EXISTS pg_trgm;