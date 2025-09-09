const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_API_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function initSmartMemoryTables() {
  console.log('🚀 Creating Smart Memory tables...');

  // Читаем SQL схему из файла
  const fs = require('fs');
  const path = require('path');
  
  try {
    const schemaPath = path.join(__dirname, 'db', 'smart_memory_schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    
    console.log('✅ Loaded schema from:', schemaPath);
    
    // Выполняем SQL через RPC функцию
    const { data, error } = await supabase.rpc('exec_sql', { query: schemaSql });

    if (error) {
      console.error('❌ Error creating tables:', error);
      
      // Если RPC функция не существует, выводим SQL для ручного выполнения
      console.log('\n📋 Please execute the following SQL in your Supabase SQL editor:');
      console.log('--- BEGIN SQL ---');
      console.log(schemaSql);
      console.log('--- END SQL ---');
      
      return false;
    }

    console.log('✅ Smart Memory tables created successfully');
    return true;

  } catch (error) {
    console.error('❌ Error:', error);
    
    // Если файл не найден, выводим сообщение
    if (error.code === 'ENOENT') {
      console.log('❌ Schema file not found. Please check the path to smart_memory_schema.sql');
    }
    
    return false;
  }
}

// Тестируем подключение
async function testConnection() {
  try {
    const { data, error } = await supabase
      .from('memory_entries')
      .select('count')
      .limit(1);

    if (error) {
      console.log('ℹ️  Smart Memory tables do not exist yet - this is expected');
      return true; // Это нормально, если таблицы еще не созданы
    }

    console.log('✅ Supabase connection working');
    return true;
  } catch (error) {
    console.error('❌ Connection error:', error);
    return false;
  }
}

async function main() {
  console.log('🔧 Initializing Smart Memory tables...');
  console.log('URL:', supabaseUrl);
  console.log('Key length:', supabaseKey?.length);

  const connected = await testConnection();
  if (!connected) {
    console.log('❌ Cannot connect to Supabase');
    return;
  }

  const created = await initSmartMemoryTables();
  if (created) {
    console.log('🎉 Smart Memory database initialized successfully!');
  } else {
    console.log('⚠️  Please create tables manually using the SQL provided above');
  }
}

main().catch(console.error);