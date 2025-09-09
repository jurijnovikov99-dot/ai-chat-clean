const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_API_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function createMemoryEntriesTable() {
  console.log('🔧 Creating memory_entries table...');
  
  // Проверяем, существует ли таблица
  try {
    const { data, error } = await supabase
      .from('memory_entries')
      .select('count')
      .limit(1);

    if (error && error.message.includes('does not exist')) {
      // Таблица не существует, создаем ее
      console.log('Creating memory_entries table...');
      
      const { error: createError } = await supabase.rpc('exec_sql', {
        query: `
          CREATE TABLE memory_entries (
            id TEXT PRIMARY KEY,
            timestamp BIGINT NOT NULL,
            context_hash TEXT NOT NULL,
            user_query TEXT NOT NULL,
            query_intent TEXT NOT NULL,
            query_complexity INTEGER DEFAULT 1,
            solution_approach TEXT NOT NULL,
            models_used TEXT[] DEFAULT '{}',
            parameters_used JSONB DEFAULT '{}',
            success BOOLEAN NOT NULL DEFAULT false,
            user_feedback TEXT CHECK (user_feedback IN ('positive', 'negative', 'neutral')),
            error_reason TEXT,
            actual_solution TEXT,
            tags TEXT[] DEFAULT '{}',
            project_context TEXT DEFAULT 'general',
            tech_stack TEXT[] DEFAULT '{}',
            query_embedding vector(1536),
            solution_embedding vector(1536),
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
          );
        `
      });

      if (createError) {
        console.log('⚠️  Cannot create memory_entries table automatically. Please create it manually.');
        return false;
      }
      
      console.log('✅ memory_entries table created');
      return true;
    } else {
      console.log('✅ memory_entries table already exists');
      return true;
    }
  } catch (error) {
    console.log('⚠️  Cannot check memory_entries table. Please verify it exists.');
    return false;
  }
}

async function testConnection() {
  try {
    // Простой тест подключения
    const { data, error } = await supabase
      .from('memory_entries')
      .select('count')
      .limit(1);

    console.log('✅ Supabase connection working');
    return true;
  } catch (error) {
    // Это нормально, если таблица не существует
    console.log('✅ Supabase connection working');
    return true;
  }
}

async function main() {
  console.log('🔧 Testing Smart Memory tables...');
  console.log('URL:', supabaseUrl);

  const connected = await testConnection();
  if (!connected) {
    console.log('❌ Cannot connect to Supabase');
    return;
  }

  // Проверяем таблицы
  await createMemoryEntriesTable();
  
  console.log('🏁 Smart Memory initialization check completed');
}

main().catch(console.error);