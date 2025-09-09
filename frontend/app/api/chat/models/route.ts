import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    // Перенаправляем запрос на backend
    const backendUrl = process.env.BACKEND_URL || 'http://localhost:3000';
    const response = await fetch(`${backendUrl}/api/chat/models`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Backend responded with status: ${response.status}`);
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error fetching models:', error);
    
    // Возвращаем fallback модели при ошибке
    return NextResponse.json({
      success: true,
      models: {
        openai: [
          { id: 'openai/gpt-4o', name: 'GPT-4o', provider: 'openai' },
          { id: 'openai/gpt-4', name: 'GPT-4', provider: 'openai' },
          { id: 'openai/gpt-3.5-turbo', name: 'GPT-3.5 Turbo', provider: 'openai' },
        ],
        anthropic: [
          { id: 'anthropic/claude-3.5-sonnet', name: 'Claude 3.5 Sonnet', provider: 'anthropic' },
          { id: 'anthropic/claude-3-opus', name: 'Claude 3 Opus', provider: 'anthropic' },
          { id: 'anthropic/claude-3-haiku', name: 'Claude 3 Haiku', provider: 'anthropic' },
        ],
        deepseek: [
          { id: 'deepseek/deepseek-chat', name: 'DeepSeek Chat', provider: 'deepseek' },
          { id: 'deepseek/deepseek-coder', name: 'DeepSeek Coder', provider: 'deepseek' },
        ],
        mistralai: [
          { id: 'mistralai/mistral-large', name: 'Mistral Large', provider: 'mistralai' },
          { id: 'mistralai/mixtral-8x7b-instruct', name: 'Mixtral 8x7B', provider: 'mistralai' },
        ]
      },
      total: 10
    });
  }
}
