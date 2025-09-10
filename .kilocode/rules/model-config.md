# Model Configuration

This file contains the model configuration for the AI Chat Clean project.

## Default Models by Mode

### Planning Mode (Architect)
- Default: `anthropic/claude-3-haiku-20240307`
- Alternative: `openai/gpt-4o-mini`

### Execution Mode (Worker)
- Default: `anthropic/claude-3-5-sonnet-20240620`
- Alternative: `openai/gpt-4o`

### Chat Mode
- Default: `anthropic/claude-3-haiku-20240307`
- Alternative: `openai/gpt-4o-mini`

## Available Model Categories

### Anthropic Claude Models
- `anthropic/claude-3-5-sonnet-20240620` - Most capable
- `anthropic/claude-3-opus-20240229` - Best for complex tasks
- `anthropic/claude-3-sonnet-20240229` - Balanced performance
- `anthropic/claude-3-haiku-20240307` - Fastest and most cost-effective

### OpenAI GPT Models
- `openai/gpt-4o` - Most capable GPT model
- `openai/gpt-4o-mini` - Fast and cost-effective
- `openai/gpt-4-turbo` - Previous generation
- `openai/gpt-3.5-turbo` - Oldest but still effective

### DeepSeek Models
- `deepseek/deepseek-chat` - General purpose
- `deepseek/deepseek-coder` - Code-specific tasks

### Google Gemini Models
- `google/gemini-pro-1.5` - Most capable Gemini model
- `google/gemini-pro` - Previous generation

### Meta Llama Models
- `meta-llama/llama-3.1-405b-instruct` - Most capable Llama
- `meta-llama/llama-3.1-70b-instruct` - Good balance
- `meta-llama/llama-3.1-8b-instruct` - Fast and lightweight

## Model Selection Rules

1. **Speed vs Capability**: Use faster models for simple tasks, more capable models for complex reasoning
2. **Cost Consideration**: Prefer cost-effective models for routine operations
3. **Task Type**: Use code-specific models for programming tasks
4. **Context Length**: Choose models with appropriate context windows for the task