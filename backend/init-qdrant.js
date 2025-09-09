const { QdrantClient } = require('@qdrant/js-client-rest');
const dotenv = require('dotenv');

dotenv.config();

async function initQdrantCollection() {
  console.log('🔧 Инициализируем коллекцию Qdrant...\n');

  const qdrant = new QdrantClient({
    host: process.env.QDRANT_HOST || 'localhost',
    port: parseInt(process.env.QDRANT_PORT || '6333')
  });

  const collectionName = 'slavik_memory';

  try {
    // 1. Проверяем существующие коллекции
    console.log('1. Проверяем существующие коллекции...');
    const collections = await qdrant.getCollections();
    console.log('Существующие коллекции:', collections.collections.map(c => c.name));

    // 2. Удаляем старую коллекцию если существует
    const existingCollection = collections.collections.find(c => c.name === collectionName);
    if (existingCollection) {
      console.log(`2. Удаляем старую коллекцию "${collectionName}"...`);
      await qdrant.deleteCollection(collectionName);
      console.log('✅ Старая коллекция удалена');
    }

    // 3. Создаем новую коллекцию с правильными размерами
    console.log('3. Создаем новую коллекцию с 1536 измерениями (OpenAI embeddings)...');
    await qdrant.createCollection(collectionName, {
      vectors: {
        size: 1536, // OpenAI text-embedding-ada-002 возвращает 1536 измерений
        distance: 'Cosine'
      }
    });
    console.log(`✅ Коллекция "${collectionName}" создана с 1536 измерениями`);

    // 4. Проверяем информацию о коллекции
    console.log('4. Проверяем информацию о коллекции...');
    const collectionInfo = await qdrant.getCollection(collectionName);
    console.log('Информация о коллекции:');
    console.log(`- Название: ${collectionInfo.name}`);
    console.log(`- Размер векторов: ${collectionInfo.config.params.vectors.size}`);
    console.log(`- Метрика расстояния: ${collectionInfo.config.params.vectors.distance}`);
    console.log(`- Количество точек: ${collectionInfo.points_count}`);

    console.log('\n🎉 Qdrant успешно инициализирован!');

  } catch (error) {
    console.error('❌ Ошибка инициализации Qdrant:', error);
  }
}

initQdrantCollection().catch(console.error);
