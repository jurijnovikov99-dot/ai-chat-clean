// 📝 СЕРВИС ДЛЯ РЕЖИМА CHAT-ONLY FILE CREATION

export interface FileData {
  id: string;
  name: string;
  language: string;
  content: string;
  created: Date;
  modified: Date;
  size: number;
}

export interface CreateFileRequest {
  name: string;
  content: string;
  language?: string;
}

/**
 * Простой сервис для создания и редактирования файлов в режиме Chat-Only
 * Не требует проектной индексации - работает с отдельными файлами
 */
export class FileEditorService {
  private files = new Map<string, FileData>();
  
  /**
   * Создает новый файл из кода агента
   */
  createFile(request: CreateFileRequest): FileData {
    const id = this.generateFileId();
    const language = request.language || this.detectLanguage(request.name);
    
    const file: FileData = {
      id,
      name: request.name,
      language,
      content: request.content,
      created: new Date(),
      modified: new Date(),
      size: request.content.length
    };
    
    this.files.set(id, file);
    console.log(`[FileEditor] Created file: ${request.name} (${language})`);
    
    return file;
  }
  
  /**
   * Обновляет содержимое файла
   */
  updateFile(id: string, newContent: string): FileData | null {
    const file = this.files.get(id);
    if (!file) return null;
    
    file.content = newContent;
    file.modified = new Date();
    file.size = newContent.length;
    
    console.log(`[FileEditor] Updated file: ${file.name}`);
    return file;
  }
  
  /**
   * Получает файл по ID
   */
  getFile(id: string): FileData | null {
    return this.files.get(id) || null;
  }
  
  /**
   * Получает все созданные файлы
   */
  getAllFiles(): FileData[] {
    return Array.from(this.files.values())
      .sort((a, b) => b.modified.getTime() - a.modified.getTime());
  }
  
  /**
   * Удаляет файл
   */
  deleteFile(id: string): boolean {
    return this.files.delete(id);
  }
  
  /**
   * Генерирует имя файла для скачивания
   */
  getDownloadFilename(file: FileData): string {
    return file.name.includes('.') ? file.name : `${file.name}${this.getExtensionForLanguage(file.language)}`;
  }
  
  // Вспомогательные методы
  
  private generateFileId(): string {
    return `file_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
  
  private detectLanguage(filename: string): string {
    const extension = filename.split('.').pop()?.toLowerCase();
    
    const langMap: Record<string, string> = {
      'js': 'javascript',
      'jsx': 'javascript',
      'ts': 'typescript',
      'tsx': 'typescript',
      'py': 'python',
      'java': 'java',
      'cpp': 'cpp',
      'c': 'c',
      'cs': 'csharp',
      'php': 'php',
      'rb': 'ruby',
      'go': 'go',
      'rs': 'rust',
      'html': 'html',
      'css': 'css',
      'scss': 'scss',
      'json': 'json',
      'yaml': 'yaml',
      'yml': 'yaml',
      'xml': 'xml',
      'md': 'markdown'
    };
    
    return extension ? (langMap[extension] || 'text') : 'text';
  }
  
  private getExtensionForLanguage(language: string): string {
    const extMap: Record<string, string> = {
      'javascript': '.js',
      'typescript': '.ts',
      'python': '.py',
      'java': '.java',
      'cpp': '.cpp',
      'c': '.c',
      'csharp': '.cs',
      'php': '.php',
      'ruby': '.rb',
      'go': '.go',
      'rust': '.rs',
      'html': '.html',
      'css': '.css',
      'scss': '.scss',
      'json': '.json',
      'yaml': '.yml',
      'xml': '.xml',
      'markdown': '.md'
    };
    
    return extMap[language] || '.txt';
  }
}

// Singleton instance
export const fileEditor = new FileEditorService();