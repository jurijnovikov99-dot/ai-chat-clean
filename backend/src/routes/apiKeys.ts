import { Router } from 'express';
import fs from 'fs';
import path from 'path';

const router = Router();

// Получение доступных провайдеров API
router.get('/providers', (req, res) => {
  try {
    const providers = [
      { 
        id: 'openrouter', 
        name: 'OpenRouter', 
        description: 'Primary provider for various AI models',
        envKey: 'OPENROUTER_API_KEY'
      },
      { 
        id: 'anthropic', 
        name: 'Anthropic', 
        description: 'For Claude models',
        envKey: 'ANTHROPIC_API_KEY'
      },
      { 
        id: 'openai', 
        name: 'OpenAI', 
        description: 'For GPT models',
        envKey: 'OPENAI_API_KEY'
      },
      { 
        id: 'deepseek', 
        name: 'DeepSeek', 
        description: 'For DeepSeek models',
        envKey: 'DEEPSEEK_API_KEY'
      }
    ];
    
    res.json({ providers });
  } catch (error) {
    console.error('Providers error:', error);
    res.status(500).json({ 
      error: 'Internal server error' 
    });
  }
});

// Проверка статуса API ключей (не возвращает сами ключи)
router.get('/status', (req, res) => {
  try {
    const status = {
      openrouter: !!process.env.OPENROUTER_API_KEY,
      anthropic: !!process.env.ANTHROPIC_API_KEY,
      openai: !!process.env.OPENAI_API_KEY,
      deepseek: !!process.env.DEEPSEEK_API_KEY
    };
    
    res.json({ status });
  } catch (error) {
    console.error('API Keys status error:', error);
    res.status(500).json({ 
      error: 'Internal server error' 
    });
  }
});

export default router;