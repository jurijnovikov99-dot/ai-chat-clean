import { Router } from 'express';
import axios from 'axios';

const router = Router();

// Список русских голосов ElevenLabs
const RUSSIAN_VOICES = [
  { id: 'VR6AewLTigWG4xSOukaG', name: 'Arnold (русский)', accent: 'russian' },
  { id: 'TxGEqnHWrfWFTfGW9XjX', name: 'Josh (универсальный)', accent: 'universal' },
  { id: 'nPczCjzI2devNBz1zQrb', name: 'Brian (классический)', accent: 'classy' },
  { id: 'pNInz6obpgDQGcFmaJgB', name: 'Adam (универсальный)', accent: 'universal' }
];

// Получить список доступных голосов
router.get('/voices', async (req, res) => {
  try {
    const apiKey = process.env.ELEVENLABS_API_KEY;
    
    if (!apiKey) {
      // Возвращаем fallback список русских голосов
      return res.json({
        success: true,
        voices: RUSSIAN_VOICES
      });
    }

    const response = await axios.get('https://api.elevenlabs.io/v1/voices', {
      headers: {
        'xi-api-key': apiKey
      }
    });

    // Фильтруем русские и универсальные голоса
    const russianVoices = response.data.voices?.filter((voice: any) => 
      voice.labels?.accent === 'russian' ||
      voice.labels?.language === 'ru' ||
      voice.name.toLowerCase().includes('рус') ||
      voice.name.toLowerCase().includes('russian') ||
      RUSSIAN_VOICES.some(rv => rv.id === voice.voice_id)
    ) || RUSSIAN_VOICES;

    res.json({
      success: true,
      voices: russianVoices
    });
  } catch (error) {
    console.error('Error fetching voices:', error);
    // Возвращаем fallback список
    res.json({
      success: true,
      voices: RUSSIAN_VOICES
    });
  }
});

// Создать аудио из текста
router.post('/generate', async (req, res) => {
  try {
    const { text, voiceId, modelId = 'eleven_multilingual_v2' } = req.body;
    
    if (!text) {
      return res.status(400).json({ error: 'Text is required' });
    }

    const apiKey = process.env.ELEVENLABS_API_KEY;
    
    if (!apiKey) {
      return res.status(500).json({ 
        error: 'ElevenLabs API key not configured',
        message: 'TTS service is not available without API key'
      });
    }

    const voice = voiceId || RUSSIAN_VOICES[0].id;
    
    const response = await axios.post(
      `https://api.elevenlabs.io/v1/text-to-speech/${voice}`,
      {
        text,
        model_id: modelId,
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.8,
          style: 0.0,
          use_speaker_boost: true
        }
      },
      {
        headers: {
          'xi-api-key': apiKey,
          'Content-Type': 'application/json'
        },
        responseType: 'arraybuffer'
      }
    );

    // Отправляем аудио как base64
    const audioBase64 = Buffer.from(response.data).toString('base64');
    const audioUrl = `data:audio/mpeg;base64,${audioBase64}`;

    res.json({
      success: true,
      audioUrl,
      voiceId: voice,
      text
    });
  } catch (error) {
    console.error('TTS generation error:', error);
    res.status(500).json({ 
      error: 'Failed to generate audio',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;
