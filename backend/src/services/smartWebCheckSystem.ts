/**
 * 🌐 СИСТЕМА УМНОЙ ПРОВЕРКИ В ИНТЕРНЕТЕ
 * Автоматически определяет когда нужна свежая информация и ищет в интернете
 */

export class SmartWebCheckSystem {
  
  // 🔑 Ключевые слова для автоматической проверки в интернете
  private static readonly FRESHNESS_KEYWORDS = [
    // Русские
    'проверь', 'провер', 'проверить', 'проверка',
    'новое', 'новый', 'новая', 'новые', 'нового',
    'актуальное', 'актуальный', 'актуальная', 'актуальные',
    'сегодня', 'сегодняшний', 'сегодняшняя',
    'последние', 'последний', 'последняя', 'последнее',
    'свежее', 'свежий', 'свежая', 'свежие',
    'текущий', 'текущая', 'текущее', 'текущие',
    'сейчас', 'теперь', 'недавно', 'недавний',
    'обновление', 'обновить', 'обновления',
    'что происходит', 'что случилось', 'что нового',
    
    // Транслит варианты с опечатками
    'prover', 'proveri', 'proverit', 'proverka', 'prover\'', 'prover',
    'novoe', 'novyj', 'novaja', 'novye', 'novogo', 'novy', 'noviy',
    'aktualnoe', 'aktualnyj', 'aktualnaja', 'aktualnye', 'aktualny',
    'segodnja', 'segodnja', 'segodneshnij', 'segodnyashniy', 'segodnya',
    'poslednie', 'poslednij', 'poslednyaya', 'poslednee', 'posledny',
    'svezhe', 'svezhij', 'svezhaja', 'svezhie', 'svezhy', 'svezhiy',
    'tekuschij', 'tekuschaja', 'tekuschee', 'tekuschie', 'tekuschy',
    'sejchas', 'teper', 'nedavno', 'nedavnij', 'nedavny',
    'obnovlenie', 'obnovit', 'obnovlenija', 'update',
    'chto proishodit', 'chto sluchilos', 'chto novogo',
    
    // Временные указатели
    '2024', '2025', 'этот год', 'этом году',
    'etot god', 'etom godu', 'v etom godu',
    'сейчас в', 'сейчас на', 'sejchas v', 'sejchas na',
    
    // Новости и события
    'новости', 'события', 'произошло', 'случилось',
    'novosti', 'sobytija', 'proizoshlo', 'sluchilos',
    'news', 'event', 'happened', 'breaking',
    
    // Технологии
    'релиз', 'выпуск', 'версия', 'обновился',
    'reliz', 'vypusk', 'versija', 'obnovilsja',
    'release', 'version', 'updated', 'launched'
  ];

  // 🌐 Дополнительные контекстные слова (усиливают потребность в поиске)
  private static readonly CONTEXT_BOOSTERS = [
    'интернет', 'internet', 'онлайн', 'online', 'сайт', 'sajt', 'site',
    'гугл', 'google', 'поиск', 'poisk', 'search', 'найди', 'najdi', 'find',
    'wikipedia', 'википедия', 'вики', 'wiki', 'информация', 'informacija', 'info'
  ];

  /**
   * 🎯 Основная функция - нужна ли проверка в интернете?
   */
  static shouldCheckWeb(query: string): { 
    needsWebCheck: boolean; 
    confidence: number; 
    matchedKeywords: string[];
    searchQuery: string;
  } {
    const lowerQuery = query.toLowerCase();
    const matchedKeywords: string[] = [];
    let score = 0;

    // 🔍 Проверяем основные ключевые слова
    for (const keyword of this.FRESHNESS_KEYWORDS) {
      if (this.fuzzyMatch(lowerQuery, keyword)) {
        matchedKeywords.push(keyword);
        score += this.getKeywordWeight(keyword);
      }
    }

    // 🚀 Проверяем усилители контекста
    let contextBoost = 0;
    for (const booster of this.CONTEXT_BOOSTERS) {
      if (this.fuzzyMatch(lowerQuery, booster)) {
        contextBoost += 0.3;
      }
    }

    // 📅 Дополнительные проверки
    const hasTimeReference = this.hasTimeReference(lowerQuery);
    const hasQuestionWords = this.hasQuestionWords(lowerQuery);
    
    if (hasTimeReference) score += 1.5;
    if (hasQuestionWords) score += 0.5;
    
    const finalScore = Math.min(score + contextBoost, 5.0);
    const confidence = (finalScore / 5.0) * 100;
    
    // 🎯 Решение: нужна ли проверка?
    const needsWebCheck = finalScore >= 1.0; // Порог для автоматической проверки
    
    // 🔍 Генерируем поисковый запрос
    const searchQuery = this.generateSearchQuery(query, matchedKeywords);

    console.log(`[SmartWebCheck] Query: "${query}"`);
    console.log(`[SmartWebCheck] Score: ${finalScore.toFixed(1)}, Confidence: ${confidence.toFixed(1)}%`);
    console.log(`[SmartWebCheck] Matched: [${matchedKeywords.join(', ')}]`);
    console.log(`[SmartWebCheck] Decision: ${needsWebCheck ? '🌐 WEB CHECK' : '💬 NO CHECK'}`);

    return {
      needsWebCheck,
      confidence,
      matchedKeywords,
      searchQuery
    };
  }

  /**
   * 🔍 Нечеткое сравнение с учетом опечаток
   */
  private static fuzzyMatch(text: string, keyword: string): boolean {
    // Прямое совпадение
    if (text.includes(keyword)) return true;
    
    // Проверка с учетом близких символов (транслит опечатки)
    const substitutions: { [key: string]: string[] } = {
      'c': ['s', 'k'], 's': ['c', 'z'], 'z': ['s'],
      'i': ['y', 'j'], 'y': ['i', 'j'], 'j': ['i', 'y'],
      'h': ['x', 'g'], 'x': ['h', 'ks'], 'g': ['h'],
      'u': ['oo', 'ou'], 'oo': ['u'], 'ou': ['u'],
      'e': ['ye', 'ie'], 'ye': ['e'], 'ie': ['e'],
      'a': ['ya'], 'ya': ['a'],
      'o': ['yo'], 'yo': ['o']
    };

    // Проверяем вариации с заменами символов
    for (let i = 0; i < keyword.length; i++) {
      const char = keyword[i];
      const alternatives = substitutions[char];
      if (alternatives) {
        for (const alt of alternatives) {
          const variant = keyword.substring(0, i) + alt + keyword.substring(i + 1);
          if (text.includes(variant)) return true;
        }
      }
    }

    // Проверка на пропущенные/лишние символы (до 2 символов)
    if (Math.abs(text.length - keyword.length) <= 2) {
      const distance = this.levenshteinDistance(text, keyword);
      return distance <= 2;
    }

    return false;
  }

  /**
   * 📊 Вес ключевого слова
   */
  private static getKeywordWeight(keyword: string): number {
    // Особо важные слова
    const highWeight = ['prover', 'провер', 'novoe', 'новое', 'aktualnoe', 'актуальное', 'segodnja', 'сегодня'];
    if (highWeight.some(hw => keyword.includes(hw))) return 2.0;
    
    // Временные указатели
    if (['2024', '2025', 'сейчас', 'sejchas'].some(tw => keyword.includes(tw))) return 1.5;
    
    // Обычные слова
    return 1.0;
  }

  /**
   * 📅 Проверка временных ссылок
   */
  private static hasTimeReference(query: string): boolean {
    const timeWords = [
      'сегодня', 'вчера', 'завтра', 'сейчас', 'недавно',
      'segodnja', 'vchera', 'zavtra', 'sejchas', 'nedavno',
      'today', 'yesterday', 'now', 'recently', 'latest'
    ];
    
    return timeWords.some(word => this.fuzzyMatch(query, word));
  }

  /**
   * ❓ Проверка вопросительных слов
   */
  private static hasQuestionWords(query: string): boolean {
    const questionWords = [
      'что', 'как', 'где', 'когда', 'почему', 'какой', 'какая', 'какое',
      'chto', 'kak', 'gde', 'kogda', 'pochemu', 'kakoj', 'kakaja', 'kakoe',
      'what', 'how', 'where', 'when', 'why', 'which'
    ];
    
    return questionWords.some(word => this.fuzzyMatch(query, word));
  }

  /**
   * 🔍 Генерация поискового запроса
   */
  private static generateSearchQuery(originalQuery: string, matchedKeywords: string[]): string {
    // Убираем ключевые слова проверки из запроса
    let cleanQuery = originalQuery.toLowerCase();
    
    // Удаляем слова типа "проверь", "новое" и т.д.
    const wordsToRemove = ['проверь', 'prover', 'новое', 'novoe', 'актуальное', 'aktualnoe', 'сегодня', 'segodnja'];
    for (const word of wordsToRemove) {
      cleanQuery = cleanQuery.replace(new RegExp(`\\b${word}\\b`, 'gi'), '').trim();
    }

    // Добавляем текущий год для актуальности
    const currentYear = new Date().getFullYear();
    return `${cleanQuery} ${currentYear}`.trim();
  }

  /**
   * 📏 Расстояние Левенштейна для нечеткого поиска
   */
  private static levenshteinDistance(str1: string, str2: string): number {
    const matrix = [];
    const n = str2.length;
    const m = str1.length;

    if (n === 0) return m;
    if (m === 0) return n;

    for (let i = 0; i <= n; i++) {
      matrix[i] = [i];
    }

    for (let j = 0; j <= m; j++) {
      matrix[0][j] = j;
    }

    for (let i = 1; i <= n; i++) {
      for (let j = 1; j <= m; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          );
        }
      }
    }

    return matrix[n][m];
  }
}