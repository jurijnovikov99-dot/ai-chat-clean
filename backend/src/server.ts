import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';

// Load environment variables
dotenv.config();

// Import routes
import chatRoutes from './routes/chat';
import workspaceRoutes from './routes/workspace';
import ttsRoutes from './routes/tts';
import memoryRoutes from './routes/memory';
import apiKeysRoutes from './routes/apiKeys';
import orchestratorRoutes from './routes/orchestrator';
import searchRoutes from './routes/search';
import { unifiedMemorySystem } from './services/UnifiedMemorySystem';

const app = express();
const PORT = process.env.PORT || 3000;

const API_BASE = '/api/v1';

const routesConfig = [
  { path: `${API_BASE}/tts`, router: ttsRoutes },
  { path: `${API_BASE}/memory`, router: memoryRoutes },
  { path: `${API_BASE}/api-keys`, router: apiKeysRoutes },
  { path: `${API_BASE}/orchestrator`, router: orchestratorRoutes },
  { path: `${API_BASE}/search`, router: searchRoutes },
];

routesConfig.forEach(({ path, router }) => {
  app.use(path, router);
  // Обработка 404 для этого префикса
  app.use(`${path}/*`, (req, res) => {
    res.status(404).json({ error: 'Endpoint not found' });
  });
});

app.use(cors());
app.use(express.json());

app.use('/api/chat', chatRoutes);
app.use('/api/workspace', workspaceRoutes);

app.get('/health', (req, res) => {
  res.status(200).send('OK');
});

const startServer = async () => {
  try {
    await unifiedMemorySystem.initialize();
    console.log('Unified Memory System initialized.');
    
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

export default app;
