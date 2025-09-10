# 🚀 AI Chat Clean

Это приватный проект AI-ассистента, созданный для личного использования.

## ✨ Особенности

*   **Монорепозиторий:** Backend (Node.js/Express) и Frontend (Next.js/React) в одном месте.
*   **AI Агент:** Система с планированием, инструментами и памятью.
*   **Векторный поиск:** Использует Qdrant для семантического поиска по памяти.
*   **Автоматизация:** Удобное управление через `Makefile`.
*   **KiloCode Integration:** Multi-agent architecture with specialized agents for different tasks.

## ⚙️ Установка и запуск

1.  **Установите зависимости:**
    ```bash
    make install
    ```

2.  **Создайте `.env` файл:**
    Скопируйте `.env.example` (если он есть) или создайте `backend/.env` вручную с необходимыми переменными (`SUPABASE_URL`, `SUPABASE_API_KEY`, `OPENAI_API_KEY`, `OPENROUTER_API_KEY`).

3.  **Запустите все сервисы:**
    ```bash
    make up
    ```

    Система будет доступна по адресам:
    *   **Frontend:** `http://localhost:3001`
    *   **Backend:** `http://localhost:3000`
    *   **Qdrant:** `http://localhost:6333`

## 🛠️ Доступные команды

*   `make help` - Показать все доступные команды.
*   `make up` - Запустить все сервисы.
*   `make down` - Остановить все сервисы.
*   `make status` - Проверить статус сервисов.
*   `make logs` - Показать запущенные процессы (упрощенно).
*   `make clean` - Остановить сервисы и удалить все данные (контейнеры, `node_modules`).
*   `make install` - Установить все зависимости.
*   `make test` - Запустить базовые тесты системы.
*   `make restart` - Перезапустить все сервисы.

## 🤖 KiloCode Integration Features

This project now includes KiloCode-style architecture with:

### API Key Management
Securely manage API keys for multiple providers:
- OpenRouter (Primary)
- Anthropic (Claude)
- OpenAI (GPT)
- DeepSeek

### Multi-Agent System
Specialized agents for different tasks:
- **Architect Agent** - Creates execution plans
- **Frontend Agent** - Implements React components
- **Backend Agent** - Creates API endpoints and services
- **Orchestrator** - Coordinates all agents

### Memory Bank System
Context storage and rule management:
- Project brief and goals
- Technology stack information
- Work rules and coding standards
- Best practices and patterns

### Task Orchestration
Describe complex tasks in natural language and let AI agents work together to implement them.

For detailed information about the KiloCode integration, see [README_KILO_CODE.md](README_KILO_CODE.md).