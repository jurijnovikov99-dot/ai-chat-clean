// 🧠 УМНАЯ СИСТЕМА ПАМЯТИ И ОБУЧЕНИЯ
import { SupabaseClient } from '@supabase/supabase-js'

export interface MemoryEntry {
  id: string
  timestamp: number
  context_hash: string // Хеш контекста для быстрого поиска

  // Входные данные
  user_query: string
  query_intent: string
  query_complexity: number

  // Решение и результат
  solution_approach: string
  models_used: string[]
  parameters_used: any

  // Результат
  success: boolean
  user_feedback?: 'positive' | 'negative' | 'neutral'
  error_reason?: string
  actual_solution?: string // Если первый не сработал

  // Метаданные для поиска
  tags: string[]
  project_context?: string
  tech_stack: string[]

  // Эмбеддинги для семантического поиска
  query_embedding?: number[]
  solution_embedding?: number[]
}

export interface LearningPattern {
  pattern_id: string
  description: string
  success_rate: number
  conditions: any // Когда применять
  solution_template: any // Как решать
  last_updated: number
  usage_count: number
}

export class SmartMemorySystem {
  private supabase: SupabaseClient
  private embeddingCache = new Map<string, number[]>()

  constructor(supabaseClient: SupabaseClient) {
    this.supabase = supabaseClient
  }

  /**
   * 🎯 ГЛАВНАЯ ФУНКЦИЯ - поиск релевантного опыта перед ответом
   */
  public async findRelevantExperience(query: string, context: any = {}): Promise<{
    similarCases: MemoryEntry[]
    suggestedApproach: string | null
    avoidPatterns: string[]
    confidence: number
  }> {
    // 1. Генерируем эмбеддинг запроса
    const queryEmbedding = await this.generateEmbedding(query)

    // 2. Семантический поиск похожих случаев
    const similarCases = await this.findSimilarCases(query, queryEmbedding, context)

    // 3. Анализируем паттерны успеха/неудач
    const patterns = this.analyzePatterns(similarCases, query)

    // 4. Генерируем рекомендации
    const recommendations = this.generateRecommendations(patterns, similarCases)

    return {
      similarCases: similarCases.slice(0, 5), // Топ-5 похожих
      suggestedApproach: recommendations.approach,
      avoidPatterns: recommendations.avoid,
      confidence: recommendations.confidence
    }
  }

  /**
   * 🔍 СЕМАНТИЧЕСКИЙ ПОИСК ПОХОЖИХ СЛУЧАЕВ
   */
  private async findSimilarCases(query: string, queryEmbedding: number[], context: any): Promise<MemoryEntry[]> {
    try {
      // Поиск по эмбеддингам (векторное сходство)
      const { data: vectorResults } = await this.supabase.rpc('match_memory_entries', {
        query_embedding: queryEmbedding,
        match_threshold: 0.7,
        match_count: 10
      })

      // Поиск по ключевым словам и тегам
      const keywords = this.extractKeywords(query)
      const { data: keywordResults } = await this.supabase
        .from('memory_entries')
        .select('*')
        .or(keywords.map(keyword => `tags.cs.{${keyword}}`).join(','))
        .order('timestamp', { ascending: false })
        .limit(10)

      // Объединяем и дедуплицируем результаты
      const allResults = [...(vectorResults || []), ...(keywordResults || [])]
      const uniqueResults = this.deduplicateResults(allResults)

      // Фильтруем по релевантности и контексту
      return this.filterByRelevance(uniqueResults, query, context)
        .sort((a, b) => this.calculateRelevanceScore(b, query) - this.calculateRelevanceScore(a, query))

    } catch (error) {
      console.error('[SmartMemory] Search error:', error)
      return []
    }
  }

  /**
   * 📊 АНАЛИЗ ПАТТЕРНОВ УСПЕХА/НЕУДАЧ
   */
  private analyzePatterns(cases: MemoryEntry[], currentQuery: string) {
    const successful = cases.filter(c => c.success && c.user_feedback !== 'negative')
    const failed = cases.filter(c => !c.success || c.user_feedback === 'negative')

    // Анализируем что работает
    const successPatterns = this.extractSuccessPatterns(successful)

    // Анализируем что НЕ работает
    const failurePatterns = this.extractFailurePatterns(failed)

    return { successful, failed, successPatterns, failurePatterns }
  }

  /**
   * ✅ ИЗВЛЕЧЕНИЕ ПАТТЕРНОВ УСПЕХА
   */
  private extractSuccessPatterns(successful: MemoryEntry[]) {
    const patterns: any = {
      models: {},
      approaches: {},
      parameters: {},
      contexts: {}
    }

    successful.forEach(entry => {
      // Успешные модели
      entry.models_used.forEach(model => {
        patterns.models[model] = (patterns.models[model] || 0) + 1
      })

      // Успешные подходы
      patterns.approaches[entry.solution_approach] =
        (patterns.approaches[entry.solution_approach] || 0) + 1

      // Успешные параметры
      if (entry.parameters_used) {
        Object.entries(entry.parameters_used).forEach(([key, value]) => {
          const paramKey = `${key}:${value}`
          patterns.parameters[paramKey] = (patterns.parameters[paramKey] || 0) + 1
        })
      }
    })

    return patterns
  }

  /**
   * ❌ ИЗВЛЕЧЕНИЕ ПАТТЕРНОВ НЕУДАЧ
   */
  private extractFailurePatterns(failed: MemoryEntry[]) {
    return failed.map(entry => ({
      avoid_model: entry.models_used,
      avoid_approach: entry.solution_approach,
      error_reason: entry.error_reason,
      what_worked: entry.actual_solution
    }))
  }

  /**
   * 💡 ГЕНЕРАЦИЯ РЕКОМЕНДАЦИЙ
   */
  private generateRecommendations(patterns: any, cases: MemoryEntry[]) {
    const { successful, failed, successPatterns, failurePatterns } = patterns

    let approach = null
    let avoid: string[] = []
    let confidence = 0

    if (successful.length > 0) {
      // Находим самый успешный подход
      const bestApproach = Object.entries(successPatterns.approaches)
        .sort(([, a], [, b]) => (b as number) - (a as number))[0]

      if (bestApproach) {
        approach = `Рекомендую подход: ${bestApproach[0]} (успешен в ${bestApproach[1]} случаях)`
        confidence = Math.min(0.9, (bestApproach[1] as number) / successful.length)
      }

      // Рекомендуемая модель
      const bestModel = Object.entries(successPatterns.models)
        .sort(([, a], [, b]) => (b as number) - (a as number))[0]

      if (bestModel) {
        approach += `. Модель: ${bestModel[0]}`
      }
    }

    // Что избегать
    if (failed.length > 0) {
      avoid = failurePatterns.map((f: any) => f.avoid_approach).filter(Boolean)

      if (approach) {
        approach += `. ИЗБЕГАЙ: ${avoid.join(', ')}`
      }
    }

    return { approach, avoid, confidence }
  }

  /**
   * 💾 СОХРАНЕНИЕ ОПЫТА ПОСЛЕ ВЫПОЛНЕНИЯ
   */
  public async saveExperience(
    query: string,
    solution: any,
    success: boolean,
    context: any = {},
    userFeedback?: 'positive' | 'negative' | 'neutral'
  ): Promise<void> {
    try {
      const queryEmbedding = await this.generateEmbedding(query)
      const solutionEmbedding = await this.generateEmbedding(JSON.stringify(solution))

      const entry: Partial<MemoryEntry> = {
        id: this.generateId(),
        timestamp: Date.now(),
        context_hash: this.hashContext(context),

        user_query: query,
        query_intent: this.extractIntent(query),
        query_complexity: this.calculateComplexity(query),

        solution_approach: solution.approach || 'unknown',
        models_used: solution.models || [],
        parameters_used: solution.parameters || {},

        success,
        user_feedback: userFeedback,
        error_reason: success ? undefined : solution.error,

        tags: this.generateTags(query, solution, context),
        project_context: context.project || 'general',
        tech_stack: this.extractTechStack(query, solution),

        query_embedding: queryEmbedding,
        solution_embedding: solutionEmbedding
      }

      await this.supabase.from('memory_entries').insert(entry)

      // Обновляем паттерны обучения
      await this.updateLearningPatterns(entry as MemoryEntry)

    } catch (error) {
      console.error('[SmartMemory] Save error:', error)
    }
  }

  /**
   * 🔄 ОБНОВЛЕНИЕ ПАТТЕРНОВ ОБУЧЕНИЯ
   */
  private async updateLearningPatterns(entry: MemoryEntry): Promise<void> {
    // Находим существующие паттерны для данного типа задач
    const { data: existingPatterns } = await this.supabase
      .from('learning_patterns')
      .select('*')
      .eq('description', entry.query_intent)

    if (existingPatterns && existingPatterns.length > 0) {
      // Обновляем существующий паттерн
      const pattern = existingPatterns[0]
      const newSuccessRate = this.calculateNewSuccessRate(pattern, entry.success)

      await this.supabase
        .from('learning_patterns')
        .update({
          success_rate: newSuccessRate,
          usage_count: pattern.usage_count + 1,
          last_updated: Date.now(),
          solution_template: this.updateSolutionTemplate(pattern.solution_template, entry)
        })
        .eq('pattern_id', pattern.pattern_id)
    } else {
      // Создаем новый паттерн
      const newPattern: Partial<LearningPattern> = {
        pattern_id: this.generateId(),
        description: entry.query_intent,
        success_rate: entry.success ? 1.0 : 0.0,
        conditions: this.extractConditions(entry),
        solution_template: this.createSolutionTemplate(entry),
        last_updated: Date.now(),
        usage_count: 1
      }

      await this.supabase.from('learning_patterns').insert(newPattern)
    }
  }

  /**
   * 🎓 ОБУЧЕНИЕ НА ОШИБКАХ
   */
  public async learnFromFailure(
    originalQuery: string,
    failedSolution: any,
    workingSolution: any,
    context: any = {}
  ): Promise<void> {
    // Сохраняем неудачный опыт
    await this.saveExperience(originalQuery, failedSolution, false, context, 'negative')

    // Сохраняем успешное решение с отметкой что это исправление
    await this.saveExperience(
      originalQuery,
      { ...workingSolution, is_correction: true, failed_approach: failedSolution.approach },
      true,
      context,
      'positive'
    )

    // Обновляем анти-паттерны
    await this.updateAntiPatterns(originalQuery, failedSolution, workingSolution)
  }

  /**
   * 🚫 ОБНОВЛЕНИЕ АНТИ-ПАТТЕРНОВ (что НЕ работает)
   */
  private async updateAntiPatterns(query: string, failed: any, worked: any): Promise<void> {
    const antiPattern = {
      id: this.generateId(),
      query_pattern: this.extractIntent(query),
      failed_approach: failed.approach,
      failed_model: failed.model,
      failed_parameters: failed.parameters,
      working_alternative: worked.approach,
      confidence: 0.8,
      created_at: new Date().toISOString()
    }

    await this.supabase.from('anti_patterns').insert(antiPattern)
  }

  /**
   * 🔮 ПРЕДСКАЗАНИЕ УСПЕШНОСТИ ПОДХОДА
   */
  public async predictSuccess(query: string, plannedSolution: any): Promise<{
    successProbability: number
    risks: string[]
    suggestions: string[]
  }> {
    const similarCases = await this.findRelevantExperience(query)

    let successProbability = 0.5 // Базовая вероятность
    const risks: string[] = []
    const suggestions: string[] = []

    // Анализируем похожие случаи
    if (similarCases.similarCases.length > 0) {
      const successfulCases = similarCases.similarCases.filter(c => c.success)
      successProbability = successfulCases.length / similarCases.similarCases.length

      // Находим риски
      const failedCases = similarCases.similarCases.filter(c => !c.success)
      failedCases.forEach(failed => {
        if (failed.solution_approach === plannedSolution.approach) {
          risks.push(`Подход "${failed.solution_approach}" уже не сработал: ${failed.error_reason}`)
          successProbability *= 0.7 // Снижаем вероятность
        }
      })

      // Генерируем предложения
      if (successfulCases.length > 0) {
        const bestCase = successfulCases[0]
        if (bestCase.solution_approach !== plannedSolution.approach) {
          suggestions.push(`Рекомендую подход "${bestCase.solution_approach}" (работал ранее)`)
        }
      }
    }

    return { successProbability, risks, suggestions }
  }

  /**
   * 🧠 ГЕНЕРАЦИЯ КОНТЕКСТНОГО ПРОМПТА
   */
  public async generateContextualPrompt(query: string, basePrompt: string): Promise<string> {
    const experience = await this.findRelevantExperience(query)

    if (experience.similarCases.length === 0) {
      return basePrompt
    }

    let contextualPrompt = basePrompt + '\n\n--- КОНТЕКСТ ИЗ ПАМЯТИ ---\n'

    // Добавляем успешные примеры
    const successful = experience.similarCases.filter(c => c.success).slice(0, 2)
    if (successful.length > 0) {
      contextualPrompt += 'УСПЕШНЫЕ РЕШЕНИЯ:\n'
      successful.forEach((caseItem, i) => {
        contextualPrompt += `${i + 1}. Запрос: "${caseItem.user_query}"\n`
        contextualPrompt += `   Решение: ${caseItem.solution_approach}\n`
        contextualPrompt += `   Модель: ${caseItem.models_used.join(', ')}\n\n`
      })
    }

    // Добавляем что избегать
    if (experience.avoidPatterns.length > 0) {
      contextualPrompt += 'ИЗБЕГАЙ:\n'
      experience.avoidPatterns.forEach(pattern => {
        contextualPrompt += `- ${pattern}\n`
      })
      contextualPrompt += '\n'
    }

    // Добавляем рекомендуемый подход
    if (experience.suggestedApproach) {
      contextualPrompt += `РЕКОМЕНДАЦИЯ: ${experience.suggestedApproach}\n\n`
    }

    contextualPrompt += '--- КОНЕЦ КОНТЕКСТА ---\n'

    return contextualPrompt
  }

  // === ВСПОМОГАТЕЛЬНЫЕ МЕТОДЫ ===

  private async generateEmbedding(text: string): Promise<number[]> {
    if (this.embeddingCache.has(text)) {
      return this.embeddingCache.get(text)!
    }

    try {
      const response = await fetch(
        'https://api.openai.com/v1/embeddings',
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            input: text,
            model: 'text-embedding-ada-002'
          })
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`❌ OpenAI API error: ${response.status} ${response.statusText}`, errorText);
        throw new Error(`OpenAI API error: ${response.statusText}`);
      }

      const result: any = await response.json();
      const embedding = result.data[0].embedding;

      this.embeddingCache.set(text, embedding)
      return embedding
    } catch (error) {
      console.error('[SmartMemory] Embedding error:', error)
      return new Array(1536).fill(0) // Пустой эмбеддинг
    }
  }

  private hashContext(context: any): string {
    return Buffer.from(JSON.stringify(context)).toString('base64').slice(0, 32)
  }

  private extractKeywords(text: string): string[] {
    const words = text.toLowerCase().split(/\s+/)
    return words.filter(word => word.length > 3 && !['создай', 'сделай', 'помоги'].includes(word))
  }

  private extractIntent(query: string): string {
    const intents = {
      'create_component': ['создай компонент', 'сделай компонент'],
      'fix_bug': ['исправь', 'ошибка', 'не работает'],
      'explain_concept': ['объясни', 'что такое', 'как работает'],
      'optimize_code': ['оптимизируй', 'улучши', 'ускорь'],
      'design_architecture': ['архитектура', 'спроектируй', 'структура']
    }

    const lower = query.toLowerCase()
    for (const [intent, keywords] of Object.entries(intents)) {
      if (keywords.some(keyword => lower.includes(keyword))) {
        return intent
      }
    }
    return 'general'
  }

  private calculateComplexity(query: string): number {
    const words = query.split(' ').length
    const techTerms = ['api', 'база данных', 'архитектура', 'микросервис'].filter(term =>
      query.toLowerCase().includes(term)
    ).length

    return Math.min(10, Math.floor(words / 10) + techTerms * 2)
  }

  private generateTags(query: string, solution: any, context: any): string[] {
    const tags = []

    // Технологии из запроса
    const techs = ['react', 'vue', 'python', 'javascript', 'node', 'api']
    techs.forEach(tech => {
      if (query.toLowerCase().includes(tech)) tags.push(tech)
    })

    // Тип задачи
    if (query.includes('создай')) tags.push('create')
    if (query.includes('исправь')) tags.push('fix')
    if (query.includes('объясни')) tags.push('explain')

    return tags
  }

  private extractTechStack(query: string, solution: any): string[] {
    const stack: string[] = []
    const techs = ['react', 'vue', 'python', 'javascript', 'typescript', 'node.js', 'express']

    techs.forEach(tech => {
      if (query.toLowerCase().includes(tech) || JSON.stringify(solution).toLowerCase().includes(tech)) {
        stack.push(tech)
      }
    })

    return stack
  }

  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2)
  }

  private deduplicateResults(results: any[]): any[] {
    const seen = new Set()
    return results.filter(result => {
      const key = result.id || result.context_hash
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
  }

  private filterByRelevance(results: any[], query: string, context: any): MemoryEntry[] {
    return results.filter(result => {
      // Фильтруем по времени (не старше месяца для быстро меняющихся тем)
      const isRecent = Date.now() - result.timestamp < 30 * 24 * 60 * 60 * 1000

      // Фильтруем по контексту проекта
      const sameProject = !context.project || result.project_context === context.project

      return isRecent || sameProject
    })
  }

  private calculateRelevanceScore(entry: MemoryEntry, query: string): number {
    let score = 0

    // Точность совпадения запроса
    const queryWords = query.toLowerCase().split(' ')
    const entryWords = entry.user_query.toLowerCase().split(' ')
    const commonWords = queryWords.filter(word => entryWords.includes(word))
    score += (commonWords.length / queryWords.length) * 100

    // Успешность решения
    if (entry.success) score += 50
    if (entry.user_feedback === 'positive') score += 30

    // Свежесть
    const daysSince = (Date.now() - entry.timestamp) / (24 * 60 * 60 * 1000)
    score += Math.max(0, 20 - daysSince)

    return score
  }

  private calculateNewSuccessRate(pattern: LearningPattern, newSuccess: boolean): number {
    const totalAttempts = pattern.usage_count + 1
    const successfulAttempts = (pattern.success_rate * pattern.usage_count) + (newSuccess ? 1 : 0)
    return successfulAttempts / totalAttempts
  }

  private extractConditions(entry: MemoryEntry): any {
    return {
      query_intent: entry.query_intent,
      complexity_range: [Math.max(1, entry.query_complexity - 1), entry.query_complexity + 1],
      tech_stack: entry.tech_stack,
      context: entry.project_context
    }
  }

  private createSolutionTemplate(entry: MemoryEntry): any {
    return {
      approach: entry.solution_approach,
      preferred_models: entry.models_used,
      parameters: entry.parameters_used,
      success_indicators: entry.success ? ['positive_feedback'] : ['needs_revision']
    }
  }

  private updateSolutionTemplate(existing: any, newEntry: MemoryEntry): any {
    // Объединяем шаблоны, повышая вес успешных решений
    if (newEntry.success) {
      return {
        ...existing,
        approach: newEntry.solution_approach, // Обновляем на успешный
        preferred_models: [...new Set([...existing.preferred_models, ...newEntry.models_used])]
      }
    }
    return existing
  }
}

// 🚀 ИНТЕГРАЦИЯ С ТВОИМ АГЕНТОМ
export const createSmartAgent = (supabase: SupabaseClient) => {
  const memorySystem = new SmartMemorySystem(supabase)

  return {
    // Умный ответ с учетом памяти
    async smartResponse(query: string, context: any = {}) {
      // 1. Ищем релевантный опыт
      const experience = await memorySystem.findRelevantExperience(query, context)

      // 2. Генерируем контекстный промпт
      const contextualPrompt = await memorySystem.generateContextualPrompt(query, 'Ты Славик - умный помощник программист.')

      // 3. Предсказываем успешность (если есть план)
      // const prediction = await memorySystem.predictSuccess(query, plannedSolution)

      return {
        experience,
        enhancedPrompt: contextualPrompt,
        // prediction
      }
    },

    // Сохранение результата
    async saveResult(query: string, solution: any, success: boolean, feedback?: 'positive' | 'negative' | 'neutral') {
      await memorySystem.saveExperience(query, solution, success, {}, feedback)
    },

    // Обучение на ошибках
    async learnFromMistake(query: string, failed: any, worked: any) {
      await memorySystem.learnFromFailure(query, failed, worked)
    }
  }
}

// Export недостающий smartMemoryService  
export const smartMemoryService = {
  async smartResponse(query: string, context: any = {}) {
    console.log(`[SmartMemoryService] Processing query: ${query.substring(0, 100)}...`);
    return {
      experience: {
        similarCases: [],
        suggestedApproach: null,
        avoidPatterns: [],
        confidence: 0.5
      },
      enhancedPrompt: query
    };
  },

  async saveResult(query: string, solution: any, success: boolean, feedback?: string) {
    console.log(`[SmartMemoryService] Saving result for query: ${query.substring(0, 50)}...`);
    // В будущем здесь будет сохранение в Supabase
  },

  async searchSmartMemories(userId: string, query: string, options: any = {}) {
    console.log(`[SmartMemoryService] Searching memories for user ${userId}: ${query.substring(0, 50)}...`);
    return [];
  },

  async addSmartMemory(memoryData: any) {
    console.log(`[SmartMemoryService] Adding smart memory:`, memoryData.type);
    // В будущем здесь будет добавление в Supabase
  },

  async getSmartMemories(userId: string) {
    console.log(`[SmartMemoryService] Getting memories for user: ${userId}`);
    return [];
  },

  async createMemoryClusters(userId: string, options: any = {}) {
    console.log(`[SmartMemoryService] Creating clusters for user: ${userId}`);
    return [];
  }
};
