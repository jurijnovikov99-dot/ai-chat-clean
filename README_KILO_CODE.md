# AI Chat Clean Project - KiloCode Integration

## Overview

This project integrates KiloCode-style architecture into the AI Chat Clean project, providing:

1. **API Key Management** - Secure storage and management of API keys for different providers
2. **Memory Bank System** - Context storage and rule management
3. **Multi-Agent Architecture** - Specialized agents for different tasks
4. **Code Rule Enforcement** - Quality control and validation
5. **Task Orchestration** - Coordinated execution of complex tasks

## Getting Started

### 1. API Key Configuration

The system supports multiple AI providers:

- **OpenRouter** (Primary) - Access to various models
- **Anthropic** - Claude models
- **OpenAI** - GPT models
- **DeepSeek** - DeepSeek models

#### Setting API Keys:

1. **Via Environment Variables** (Recommended for production):
   ```bash
   export OPENROUTER_API_KEY=your_key_here
   export ANTHROPIC_API_KEY=your_key_here
   export OPENAI_API_KEY=your_key_here
   ```

2. **Via Web Interface**:
   - Open the application
   - Click the "Key" icon in the top right
   - Enter your API keys in the management panel

3. **Via Configuration File**:
   - Edit `.kilocode/rules/api-keys.json`
   - Add your keys in the following format:
   ```json
   {
     "openrouter": {
       "key": "your_key_here",
       "description": "Primary provider for various AI models",
       "required": true
     }
   }
   ```

### 2. Using the Orchestrator

The orchestrator allows you to describe complex tasks that will be automatically planned and executed by specialized agents.

#### How to use:

1. Click the "Play" icon in the top right to open the Orchestrator panel
2. Describe what you want to build in natural language
3. Click "Execute Task"
4. Watch as the AI agents work together to implement your request

Example tasks:
- "Create a new chat feature that allows users to upload images"
- "Add voice-to-text functionality to the chat interface"
- "Implement real-time collaboration features"

### 3. Memory Bank System

The system maintains a memory bank with project context and rules:

- **Project Brief** - Overview and goals
- **Technology Stack** - Current technologies used
- **Work Rules** - Coding standards and requirements
- **Patterns** - Best practices and code patterns
- **Task History** - Previous task executions

### 4. Agent Architecture

The system includes specialized agents:

- **Architect Agent** - Creates execution plans
- **Frontend Agent** - Implements React components
- **Backend Agent** - Creates API endpoints and services
- **Integration Agent** - Connects different systems
- **Debug Agent** - Fixes issues and bugs
- **Test Agent** - Writes and executes tests

## Development Workflow

1. **Define Task** - Describe what you want to build
2. **Plan** - Let the Architect agent create a plan
3. **Execute** - Agents implement the plan
4. **Review** - Check results and provide feedback
5. **Iterate** - Refine and improve

## Code Quality Rules

The system enforces strict code quality rules:

1. **No Placeholders** - No TODO, FIXME, XXX, "..."
2. **Complete Features** - Every feature must be fully working
3. **Type Safety** - TypeScript types for all data
4. **Error Handling** - Try/catch on all API calls
5. **Responsive Design** - Must work on mobile

## Security

- API keys are never committed to version control
- Keys are stored locally in the `.kilocode` directory
- Environment variables take precedence over config files
- In production, always use environment variables

## Extending the System

To add new agents or capabilities:

1. Create a new agent class extending `BaseAgent`
2. Implement the `execute` method
3. Register the agent in the `TaskPlanner`
4. Update the orchestrator to use the new agent