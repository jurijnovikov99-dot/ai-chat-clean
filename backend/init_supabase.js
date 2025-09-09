const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_API_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function createTables() {
  console.log('🚀 Creating Supabase tables...');

  const sql = `
    -- Создание таблицы project_indices
    CREATE TABLE IF NOT EXISTS project_indices (
      project_id TEXT PRIMARY KEY,
      project_name TEXT NOT NULL,
      root_path TEXT NOT NULL,
      total_files INTEGER DEFAULT 0,
      total_lines INTEGER DEFAULT 0,
      main_language TEXT DEFAULT 'unknown',
      tech_stack TEXT[] DEFAULT '{}',
      dependencies JSONB DEFAULT '{}',
      project_type TEXT DEFAULT 'unknown',
      framework TEXT DEFAULT 'None',
      architecture_pattern TEXT DEFAULT 'Unknown',
      indexing_status TEXT DEFAULT 'pending',
      indexing_progress INTEGER DEFAULT 0,
      last_indexed BIGINT NOT NULL,
      index_version TEXT DEFAULT '1.0',
      project_summary TEXT,
      main_features TEXT[],
      suggested_improvements TEXT[],
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    -- Создание таблицы file_indices
    CREATE TABLE IF NOT EXISTS file_indices (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL REFERENCES project_indices(project_id) ON DELETE CASCADE,
      file_path TEXT NOT NULL,
      file_name TEXT NOT NULL,
      file_type TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      content TEXT NOT NULL,
      content_hash TEXT NOT NULL,
      language TEXT NOT NULL,
      imports TEXT[] DEFAULT '{}',
      exports TEXT[] DEFAULT '{}',
      functions TEXT[] DEFAULT '{}',
      classes TEXT[] DEFAULT '{}',
      variables TEXT[] DEFAULT '{}',
      comments_count INTEGER DEFAULT 0,
      lines_of_code INTEGER DEFAULT 0,
      is_test_file BOOLEAN DEFAULT FALSE,
      is_config_file BOOLEAN DEFAULT FALSE,
      is_entry_point BOOLEAN DEFAULT FALSE,
      complexity_score INTEGER DEFAULT 0,
      last_modified BIGINT NOT NULL,
      indexed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    -- Индексы
    CREATE INDEX IF NOT EXISTS idx_project_indices_name ON project_indices(project_name);
    CREATE INDEX IF NOT EXISTS idx_project_indices_status ON project_indices(indexing_status);
    CREATE INDEX IF NOT EXISTS idx_file_indices_project ON file_indices(project_id);
    CREATE INDEX IF NOT EXISTS idx_file_indices_language ON file_indices(language);
    CREATE INDEX IF NOT EXISTS idx_file_indices_name ON file_indices(file_name);

    -- RLS политики
    ALTER TABLE project_indices ENABLE ROW LEVEL SECURITY;
    ALTER TABLE file_indices ENABLE ROW LEVEL SECURITY;

    -- Разрешаем все операции (для разработки)
    DROP POLICY IF EXISTS "Allow all operations on project_indices" ON project_indices;
    DROP POLICY IF EXISTS "Allow all operations on file_indices" ON file_indices;

    CREATE POLICY "Allow all operations on project_indices" ON project_indices FOR ALL USING (true);
    CREATE POLICY "Allow all operations on file_indices" ON file_indices FOR ALL USING (true);
  `;

  try {
    // Выполняем SQL через RPC функцию
    const { data, error } = await supabase.rpc('exec_sql', { query: sql });

    if (error) {
      console.error('❌ Error creating tables:', error);

      // Если RPC функция не существует, создаем таблицы по частям
      console.log('Trying alternative method...');

      // Создаем project_indices
      const { error: error1 } = await supabase
        .from('project_indices')
        .select('*')
        .limit(1);

      if (error1 && error1.message.includes('does not exist')) {
        console.log('Creating tables manually...');
        // В этом случае нужно создать таблицы через Supabase Dashboard
        console.log('❌ Tables do not exist. Please create them in Supabase Dashboard using the SQL from supabase_init.sql');
        return false;
      }

      return false;
    }

    console.log('✅ Tables created successfully');
    return true;

  } catch (error) {
    console.error('❌ Error:', error);
    return false;
  }
}

// Тестируем подключение
async function testConnection() {
  try {
    const { data, error } = await supabase
      .from('project_indices')
      .select('count')
      .limit(1);

    if (error) {
      console.error('❌ Connection test failed:', error.message);
      return false;
    }

    console.log('✅ Supabase connection working');
    return true;
  } catch (error) {
    console.error('❌ Connection error:', error);
    return false;
  }
}

async function main() {
  console.log('🔧 Initializing Supabase...');
  console.log('URL:', supabaseUrl);
  console.log('Key length:', supabaseKey?.length);

  const connected = await testConnection();
  if (!connected) {
    console.log('❌ Cannot connect to Supabase');
    return;
  }

  const created = await createTables();
  if (created) {
    console.log('🎉 Database initialized successfully!');
  } else {
    console.log('❌ Failed to initialize database');
  }
}

main().catch(console.error);
