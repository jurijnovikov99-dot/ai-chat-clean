// 🧠 УМНАЯ СИСТЕМА СЖАТИЯ ПАМЯТИ И СУММАРИЗАЦИИ

import { SupabaseClient } from '@supabase/supabase-js'

export interface ConversationMemory {
  id: string
  project_id: string
  session_id: string

  // Временные метки
  time_window_start: number
  time_window_end: number

  // Исходные данные
  original_messages: MessageEntry[]
  original_tokens: number

  // Сжатые данные
  summary: string
  key_decisions: string[]
  code_changes: CodeChange[]
  learned_patterns: string[]

  // Метаданные
  compression_ratio: number // Во сколько раз сжали
  importance_score: number  // Насколько важна эта сессия
  compression_type: 'automatic' | 'forced' | 'semantic'

  created_at: number
}

export interface MessageEntry {
  id: string
  timestamp: number
  role: 'user' | 'assistant'
  content: string
  context_files: string[]
  action_type?: 'create' | 'modify' | 'search' | 'analyze'
  success: boolean
}

export interface CodeChange {
  file_path: string
  change_type: 'created' | 'modified' | 'deleted'
  description: string
  key_changes: string[]
}

export interface MemoryLayer {
  layer_name: string
  time_range: 'recent' | 'short_term' | 'long_term' | 'archived'
  max_tokens: number
  compression_threshold: number
  retention_days: number
}

export class MemoryCompressionSystem {
  private supabase: SupabaseClient
  private currentSession: MessageEntry[] = []
  private sessionStartTime: number = Date.now()

  // Настройки слоев памяти
  private memoryLayers: MemoryLayer[] = [
    {
      layer_name: 'recent',
      time_range: 'recent',
      max_tokens: 50000,        // Последние 50K токенов - полный контекст
      compression_threshold: 0, // Не сжимаем
      retention_days: 1
    },
    {
      layer_name: 'short_term',
      time_range: 'short_term',
      max_tokens: 100000,       // 100K токенов - легкое сжатие
      compression_threshold: 0.3, // Сжимаем на 30%
      retention_days: 7
    },
    {
      layer_name: 'long_term',
      time_range: 'long_term',
      max_tokens: 200000,       // 200K токенов - сильное сжатие
      compression_threshold: 0.7, // Сжимаем на 70%
      retention_days: 30
    },
    {
      layer_name: 'archived',
      time_range: 'archived',
      max_tokens: 50000,        // 50K токенов - только ключевое
      compression_threshold: 0.9, // Сжимаем на 90%
      retention_days: 365
    }
  ]

  constructor(supabaseClient: SupabaseClient) {
    this.supabase = supabaseClient

    // Автоматическое сжатие каждые 30 минут
    setInterval(() => this.performAutomaticCompression(), 30 * 60 * 1000)
  }

  /**
   * 🎯 ДОБАВЛЕНИЕ СООБЩЕНИЯ В ТЕКУЩУЮ СЕССИЮ
   */
  public addMessage(
    role: 'user' | 'assistant',
    content: string,
    metadata: {
      contextFiles?: string[]
      actionType?: string
      success?: boolean
    } = {}
  ): void {
    const message: MessageEntry = {
      id: this.generateId(),
      timestamp: Date.now(),
      role,
      content,
      context_files: metadata.contextFiles || [],
      action_type: metadata.actionType as any,
      success: metadata.success ?? true
    }

    this.currentSession.push(message)

    // Проверяем нужно ли сжатие
    if (this.shouldTriggerCompression()) {
      this.performAutomaticCompression()
    }
  }

  /**
   * 📝 ПОЛУЧЕНИЕ ОПТИМАЛЬНОГО КОНТЕКСТА ДЛЯ АГЕНТА
   */
  public async getOptimalContext(
    projectId: string,
    maxTokens: number = 3500000, // MiniMax лимит
    focusAreas?: string[]
  ): Promise<{
    recentMessages: MessageEntry[]
    compressedHistory: string
    keyPatterns: string[]
    relevantChanges: CodeChange[]
    totalTokens: number
  }> {
    console.log('[MemoryCompression] 🔍 Building optimal context...')

    // 1. Получаем свежие сообщения (полный контекст)
    const recentMessages = this.currentSession.slice(-20) // Последние 20 сообщений

    // 2. Получаем сжатую историю
    const compressedHistory = await this.getCompressedHistory(projectId, focusAreas)

    // 3. Извлекаем ключевые паттерны
    const keyPatterns = await this.extractKeyPatterns(projectId)

    // 4. Получаем релевантные изменения кода
    const relevantChanges = await this.getRelevantCodeChanges(projectId, focusAreas)

    // 5. Подсчитываем токены
    const totalTokens = this.calculateTotalTokens({
      recentMessages,
      compressedHistory,
      keyPatterns,
      relevantChanges
    })

    // 6. Оптимизируем если превышаем лимит
    if (totalTokens > maxTokens) {
      return await this.optimizeContext(
        { recentMessages, compressedHistory, keyPatterns, relevantChanges },
        maxTokens
      )
    }

    return {
      recentMessages,
      compressedHistory,
      keyPatterns,
      relevantChanges,
      totalTokens
    }
  }

  /**
   * 🗜️ АВТОМАТИЧЕСКОЕ СЖАТИЕ ПАМЯТИ
   */
  private async performAutomaticCompression(): Promise<void> {
    if (this.currentSession.length < 10) return // Мало сообщений для сжатия

    console.log('[MemoryCompression] 🗜️ Performing automatic compression...')

    try {
      // 1. Определяем временные окна для сжатия
      const timeWindows = this.createTimeWindows()

      for (const window of timeWindows) {
        await this.compressTimeWindow(window)
      }

      // 2. Очищаем текущую сессию (оставляем только недавние)
      const cutoffTime = Date.now() - (10 * 60 * 1000) // 10 минут назад
      this.currentSession = this.currentSession.filter(
        msg => msg.timestamp > cutoffTime
      )

      console.log('[MemoryCompression] ✅ Compression completed')

    } catch (error) {
      console.error('[MemoryCompression] ❌ Compression failed:', error)
    }
  }

  /**
   * 🕰️ СОЗДАНИЕ ВРЕМЕННЫХ ОКОН ДЛЯ СЖАТИЯ
   */
  private createTimeWindows(): { start: number, end: number, messages: MessageEntry[] }[] {
    const windows: { start: number, end: number, messages: MessageEntry[] }[] = []
    const now = Date.now()

    // Группируем сообщения по времени (по 30 минут)
    const windowSize = 30 * 60 * 1000 // 30 минут
    const oldMessages = this.currentSession.filter(
      msg => now - msg.timestamp > windowSize
    )

    if (oldMessages.length === 0) return windows

    // Сортируем по времени
    oldMessages.sort((a, b) => a.timestamp - b.timestamp)

    // Создаем окна
    let windowStart = oldMessages[0].timestamp
    let currentWindow: MessageEntry[] = []

    for (const message of oldMessages) {
      if (message.timestamp - windowStart > windowSize && currentWindow.length > 0) {
        // Завершаем текущее окно
        windows.push({
          start: windowStart,
          end: windowStart + windowSize,
          messages: [...currentWindow]
        })

        // Начинаем новое окно
        windowStart = message.timestamp
        currentWindow = [message]
      } else {
        currentWindow.push(message)
      }
    }

    // Добавляем последнее окно
    if (currentWindow.length > 0) {
      windows.push({
        start: windowStart,
        end: now,
        messages: currentWindow
      })
    }

    return windows
  }

  /**
   * 🗜️ СЖАТИЕ ВРЕМЕННОГО ОКНА
   */
  private async compressTimeWindow(window: {
    start: number,
    end: number,
    messages: MessageEntry[]
  }): Promise<void> {
    if (window.messages.length < 3) return // Слишком мало для сжатия

    console.log(`[MemoryCompression] Compressing window: ${window.messages.length} messages`)

    // 1. Анализируем содержимое окна
    const analysis = this.analyzeTimeWindow(window.messages)

    // 2. Генерируем сжатое представление через AI
    const compression = await this.generateCompression(window.messages, analysis)

    // 3. Сохраняем в базу
    const memoryEntry: Partial<ConversationMemory> = {
      id: this.generateId(),
      project_id: this.getCurrentProjectId(),
      session_id: this.getCurrentSessionId(),
      time_window_start: window.start,
      time_window_end: window.end,
      original_messages: window.messages,
      original_tokens: this.calculateTokensForMessages(window.messages),
      summary: compression.summary,
      key_decisions: compression.keyDecisions,
      code_changes: compression.codeChanges,
      learned_patterns: compression.learnedPatterns,
      compression_ratio: compression.compressionRatio,
      importance_score: analysis.importanceScore,
      compression_type: 'automatic',
      created_at: Date.now()
    }

    await this.supabase.from('conversation_memory').insert(memoryEntry)
  }

  /**
   * 📊 АНАЛИЗ ВРЕМЕННОГО ОКНА
   */
  private analyzeTimeWindow(messages: MessageEntry[]): {
    importanceScore: number
    topics: string[]
    codeFiles: string[]
    actionTypes: string[]
    successRate: number
  } {
    const topics = new Set<string>()
    const codeFiles = new Set<string>()
    const actionTypes = new Set<string>()
    let successCount = 0

    messages.forEach(msg => {
      // Извлекаем темы из содержимого
      const words = msg.content.toLowerCase().split(/\s+/)
      words.forEach(word => {
        if (word.length > 5 && this.isImportantWord(word)) {
          topics.add(word)
        }
      })

      // Собираем файлы
      msg.context_files.forEach(file => codeFiles.add(file))

      // Типы действий
      if (msg.action_type) actionTypes.add(msg.action_type)

      // Успешность
      if (msg.success) successCount++
    })

    // Рассчитываем важность
    let importanceScore = 5 // Базовая важность

    // Увеличиваем за разнообразие тем
    importanceScore += Math.min(topics.size * 0.5, 3)

    // Увеличиваем за изменения кода
    if (codeFiles.size > 0) importanceScore += 2
    if (actionTypes.has('create')) importanceScore += 2
    if (actionTypes.has('modify')) importanceScore += 1

    // Снижаем за неудачи
    const successRate = successCount / messages.length
    if (successRate < 0.5) importanceScore -= 2

    return {
      importanceScore: Math.max(1, Math.min(10, importanceScore)),
      topics: Array.from(topics).slice(0, 10),
      codeFiles: Array.from(codeFiles),
      actionTypes: Array.from(actionTypes),
      successRate
    }
  }

  /**
   * 🤖 ГЕНЕРАЦИЯ СЖАТОГО ПРЕДСТАВЛЕНИЯ
   */
  private async generateCompression(
    messages: MessageEntry[],
    analysis: any
  ): Promise<{
    summary: string
    keyDecisions: string[]
    codeChanges: CodeChange[]
    learnedPatterns: string[]
    compressionRatio: number
  }> {
    // Формируем контекст для AI
    const context = messages.map(msg =>
      `[${msg.role}]: ${msg.content.slice(0, 500)}...`
    ).join('\n')

    const compressionPrompt = `
Проанализируй диалог программиста и помощника и создай КРАТКОЕ сжатие:

ИСХОДНЫЙ ДИАЛОГ:
${context}

МЕТАДАННЫЕ:
- Файлы: ${analysis.codeFiles.join(', ')}
- Действия: ${analysis.actionTypes.join(', ')}
- Темы: ${analysis.topics.join(', ')}
- Успешность: ${(analysis.successRate * 100).toFixed(0)}%

ЗАДАЧА: Создай JSON с краткой сжатой информацией:

{
  "summary": "Краткое описание что обсуждали и делали (2-3 предложения)",
  "keyDecisions": ["ключевое решение 1", "решение 2"],
  "codeChanges": [
    {
      "file_path": "путь к файлу",
      "change_type": "created/modified/deleted",
      "description": "что изменили",
      "key_changes": ["изменение 1", "изменение 2"]
    }
  ],
  "learnedPatterns": ["паттерн 1", "паттерн 2"],
  "compressionRatio": 0.8
}

ВАЖНО: Будь МАКСИМАЛЬНО краток, сохраняй только ключевое!
`

    try {
      // Вызываем модель для сжатия (используем быструю модель)
      const response = await this.callCompressionModel(compressionPrompt)
      const result = JSON.parse(response)

      // Рассчитываем реальный коэффициент сжатия
      const originalTokens = this.calculateTokensForMessages(messages)
      const compressedTokens = this.estimateTokens(JSON.stringify(result))
      result.compressionRatio = compressedTokens / originalTokens

      return result

    } catch (error) {
      console.error('[MemoryCompression] AI compression failed:', error)

      // Fallback: простое сжатие
      return {
        summary: `Обсуждение ${analysis.topics.slice(0, 3).join(', ')}. Файлы: ${analysis.codeFiles.slice(0, 3).join(', ')}`,
        keyDecisions: [`Работа с ${analysis.actionTypes.join(', ')}`],
        codeChanges: analysis.codeFiles.map((file: string) => ({
          file_path: file,
          change_type: 'modified' as any,
          description: 'Изменения в файле',
          key_changes: ['Обновлен код']
        })),
        learnedPatterns: analysis.topics.slice(0, 2),
        compressionRatio: 0.3
      }
    }
  }

  /**
   * 📚 ПОЛУЧЕНИЕ СЖАТОЙ ИСТОРИИ
   */
  private async getCompressedHistory(
    projectId: string,
    focusAreas?: string[]
  ): Promise<string> {
    const { data: memories } = await this.supabase
      .from('conversation_memory')
      .select('*')
      .eq('project_id', projectId)
      .order('time_window_end', { ascending: false })
      .limit(20)

    if (!memories || memories.length === 0) {
      return 'История работы с проектом пуста.'
    }

    let history = '=== СЖАТАЯ ИСТОРИЯ РАБОТЫ ===\n\n'

    memories.forEach((memory, index) => {
      const timeAgo = this.formatTimeAgo(memory.time_window_end)

      history += `📅 ${timeAgo} (важность: ${memory.importance_score}/10)\n`
      history += `📝 ${memory.summary}\n`

      if (memory.key_decisions.length > 0) {
        history += `🎯 Решения: ${memory.key_decisions.join(', ')}\n`
      }

      if (memory.code_changes.length > 0) {
        const files = memory.code_changes.map((c: any) => c.file_path).join(', ')
        history += `💻 Изменения: ${files}\n`
      }

      history += '\n'
    })

    // Фильтруем по областям фокуса если указаны
    if (focusAreas && focusAreas.length > 0) {
      const filteredMemories = memories.filter(memory =>
        focusAreas.some(area =>
          memory.summary.toLowerCase().includes(area.toLowerCase()) ||
          memory.code_changes.some((change: any) =>
            change.file_path.toLowerCase().includes(area.toLowerCase())
          )
        )
      )

      if (filteredMemories.length > 0) {
        history += '\n=== РЕЛЕВАНТНАЯ ИСТОРИЯ ===\n'
        filteredMemories.slice(0, 5).forEach(memory => {
          history += `• ${memory.summary}\n`
        })
      }
    }

    return history
  }

  /**
   * 🔑 ИЗВЛЕЧЕНИЕ КЛЮЧЕВЫХ ПАТТЕРНОВ
   */
  private async extractKeyPatterns(projectId: string): Promise<string[]> {
    const { data: memories } = await this.supabase
      .from('conversation_memory')
      .select('learned_patterns')
      .eq('project_id', projectId)
      .order('importance_score', { ascending: false })
      .limit(10)

    const allPatterns = new Set<string>()

    memories?.forEach(memory => {
      memory.learned_patterns.forEach((pattern: string) => allPatterns.add(pattern))
    })

    return Array.from(allPatterns).slice(0, 15)
  }

  /**
   * 💻 ПОЛУЧЕНИЕ РЕЛЕВАНТНЫХ ИЗМЕНЕНИЙ КОДА
   */
  private async getRelevantCodeChanges(
    projectId: string,
    focusAreas?: string[]
  ): Promise<CodeChange[]> {
    const { data: memories } = await this.supabase
      .from('conversation_memory')
      .select('code_changes')
      .eq('project_id', projectId)
      .order('time_window_end', { ascending: false })
      .limit(5)

    const allChanges: CodeChange[] = []

    memories?.forEach(memory => {
      allChanges.push(...memory.code_changes)
    })

    // Фильтруем по областям фокуса
    if (focusAreas && focusAreas.length > 0) {
      return allChanges.filter(change =>
        focusAreas.some(area =>
          change.file_path.toLowerCase().includes(area.toLowerCase()) ||
          change.description.toLowerCase().includes(area.toLowerCase())
        )
      )
    }

    return allChanges.slice(0, 10)
  }

  // === ВСПОМОГАТЕЛЬНЫЕ МЕТОДЫ ===

  private shouldTriggerCompression(): boolean {
    const sessionDuration = Date.now() - this.sessionStartTime
    const messageCount = this.currentSession.length
    const totalTokens = this.calculateTokensForMessages(this.currentSession)

    // Триггеры сжатия:
    return (
      sessionDuration > 60 * 60 * 1000 ||  // Сессия длится больше часа
      messageCount > 50 ||                  // Больше 50 сообщений
      totalTokens > 100000                  // Больше 100K токенов
    )
  }

  private optimizeContext(context: any, maxTokens: number): any {
    // Урезаем контекст до лимита
    let currentTokens = context.totalTokens

    // Сначала урезаем историю
    if (currentTokens > maxTokens) {
      const historyTokens = this.estimateTokens(context.compressedHistory)
      const targetHistoryTokens = Math.max(1000, historyTokens * 0.5)
      context.compressedHistory = this.truncateText(context.compressedHistory, targetHistoryTokens)
      currentTokens = this.calculateTotalTokens(context)
    }

    // Потом урезаем паттерны
    if (currentTokens > maxTokens) {
      context.keyPatterns = context.keyPatterns.slice(0, 5)
      currentTokens = this.calculateTotalTokens(context)
    }

    // В крайнем случае урезаем сообщения
    if (currentTokens > maxTokens) {
      context.recentMessages = context.recentMessages.slice(-10)
      currentTokens = this.calculateTotalTokens(context)
    }

    context.totalTokens = currentTokens
    return context
  }

  private calculateTotalTokens(context: any): number {
    return (
      this.calculateTokensForMessages(context.recentMessages || []) +
      this.estimateTokens(context.compressedHistory || '') +
      this.estimateTokens(JSON.stringify(context.keyPatterns || [])) +
      this.estimateTokens(JSON.stringify(context.relevantChanges || []))
    )
  }

  private calculateTokensForMessages(messages: MessageEntry[]): number {
    return messages.reduce((total, msg) =>
      total + this.estimateTokens(msg.content), 0
    )
  }

  private estimateTokens(text: string): number {
    return Math.ceil(text.length / 4) // ~4 символа = 1 токен
  }

  private truncateText(text: string, maxTokens: number): string {
    const maxChars = maxTokens * 4
    if (text.length <= maxChars) return text

    return text.slice(0, maxChars) + '...[truncated]'
  }

  private isImportantWord(word: string): boolean {
    const techWords = [
      'component', 'function', 'class', 'method', 'variable',
      'react', 'vue', 'angular', 'typescript', 'javascript',
      'database', 'api', 'server', 'client', 'frontend', 'backend'
    ]

    return techWords.includes(word.toLowerCase()) ||
      /^[A-Z][a-z]+/.test(word) // CamelCase слова
  }

  private formatTimeAgo(timestamp: number): string {
    const diff = Date.now() - timestamp
    const minutes = Math.floor(diff / (60 * 1000))
    const hours = Math.floor(diff / (60 * 60 * 1000))
    const days = Math.floor(diff / (24 * 60 * 60 * 1000))

    if (days > 0) return `${days} дн. назад`
    if (hours > 0) return `${hours} ч. назад`
    if (minutes > 0) return `${minutes} мин. назад`
    return 'только что'
  }

  private async callCompressionModel(prompt: string): Promise<string> {
    // Здесь вызываем быструю модель для сжатия (например, Qwen)
    // const response = await fetch('your-api-endpoint', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({
    //     model: 'qwen/qwen-2.5-72b-instruct',
    //     messages: [{ role: 'user', content: prompt }],
    //     max_tokens: 2000,
    //     temperature: 0.1
    //   })
    // })

    // Заглушка - замени на реальный вызов
    return `{
      "summary": "Обсуждение создания компонентов React с TypeScript типами",
      "keyDecisions": ["Использовать функциональные компоненты", "Добавить PropTypes"],
      "codeChanges": [],
      "learnedPatterns": ["React hooks", "TypeScript interfaces"],
      "compressionRatio": 0.2
    }`
  }

  private getCurrentProjectId(): string {
    // Получаем из workspace или context
    return 'current_project_id' // Замени на реальную логику
  }

  private getCurrentSessionId(): string {
    return `session_${this.sessionStartTime}`
  }

  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2)
  }

  /**
   * 🧹 ОЧИСТКА СТАРОЙ ПАМЯТИ
   */
  public async cleanupOldMemory(): Promise<void> {
    const cutoffTime = Date.now() - (365 * 24 * 60 * 60 * 1000) // Год назад

    await this.supabase
      .from('conversation_memory')
      .delete()
      .lt('time_window_end', cutoffTime)
      .lt('importance_score', 3) // Удаляем только неважные
  }
}

// 🚀 ЭКСПОРТ
// export const memoryCompression = new MemoryCompressionSystem(supabase)
