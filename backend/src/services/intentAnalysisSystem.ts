export class IntentAnalysisSystem {
  async analyzeIntent(message: string): Promise<string> {
    try {
      console.log(`[IntentAnalysis] Analyzing: "${message.substring(0, 50)}..."`);
      
      // Простой анализ намерений по ключевым словам
      const lowerMessage = message.toLowerCase();
      
      // Код/программирование
      if (this.containsCodeKeywords(lowerMessage)) {
        return 'code_generation';
      }
      
      // Файловые операции
      if (this.containsFileKeywords(lowerMessage)) {
        return 'file_operations';
      }
      
      // Веб поиск
      if (this.containsWebKeywords(lowerMessage)) {
        return 'web_search';
      }
      
      // Проект/работа
      if (this.containsProjectKeywords(lowerMessage)) {
        return 'project_work';
      }
      
      // Общий вопрос
      return 'general_question';
      
    } catch (error) {
      console.error('[IntentAnalysis] Error:', error);
      return 'general_question';
    }
  }

  private containsCodeKeywords(text: string): boolean {
    const keywords = ['код', 'code', 'функция', 'function', 'класс', 'class', 'программа', 'program', 'script', 'скрипт'];
    return keywords.some(keyword => text.includes(keyword));
  }

  private containsFileKeywords(text: string): boolean {
    const keywords = ['файл', 'file', 'создать', 'create', 'удалить', 'delete', 'папка', 'folder', 'директория', 'directory'];
    return keywords.some(keyword => text.includes(keyword));
  }

  private containsWebKeywords(text: string): boolean {
    const keywords = ['поиск', 'search', 'найти', 'find', 'google', 'интернет', 'web', 'сайт', 'website'];
    return keywords.some(keyword => text.includes(keyword));
  }

  private containsProjectKeywords(text: string): boolean {
    const keywords = ['проект', 'project', 'приложение', 'app', 'сайт', 'website', 'разработка', 'development'];
    return keywords.some(keyword => text.includes(keyword));
  }
}

// Singleton
export const intentAnalysisSystem = new IntentAnalysisSystem();
