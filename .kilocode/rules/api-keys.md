# API Keys Configuration

This file contains the API keys configuration for the AI Chat Clean project.

## Supported Providers

1. **OpenRouter** - Primary provider for various AI models
2. **Anthropic** - For Claude models
3. **OpenAI** - For GPT models
4. **DeepSeek** - For DeepSeek models

## Configuration Format

API keys should be stored in the following format:

```
OPENROUTER_API_KEY=your_openrouter_key_here
ANTHROPIC_API_KEY=your_anthropic_key_here
OPENAI_API_KEY=your_openai_key_here
DEEPSEEK_API_KEY=your_deepseek_key_here
```

## Security Notes

- Never commit actual API keys to version control
- Use environment variables in production
- This file is for local development only
- The file is included in .gitignore to prevent accidental commits