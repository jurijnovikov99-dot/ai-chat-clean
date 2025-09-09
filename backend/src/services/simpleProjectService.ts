// 🗂️ ПРОСТОЙ СЕРВИС ДЛЯ FULL WORKSPACE MODE

import fs from 'fs/promises';
import fsSync from 'fs';
import path from 'path';
import { createHash } from 'crypto';

export interface ProjectFile {
  id: string;
  path: string;
  name: string;
  extension: string;
  language: string;
  size: number;
  content?: string;
  lastModified: Date;
}

export interface Project {
  id: string;
  name: string;
  path: string;
  files: ProjectFile[];
  stats: {
    totalFiles: number;
    totalSize: number;
    languages: Record<string, number>;
  };
  indexed: Date;
}

/**
 * Простой сервис для работы с проектами в режиме Full Workspace
 * Быстрая индексация без AI анализа - только структура файлов
 */
export class SimpleProjectService {
  private projects = new Map<string, Project>();
  private fileContents = new Map<string, string>();
  
  /**
   * Индексирует проект по указанному пути
   */
  async indexProject(projectPath: string, projectName: string): Promise<Project> {
    console.log(`[SimpleProject] Indexing project: ${projectName} at ${projectPath}`);
    
    try {
      // Проверяем существование папки
      await fs.access(projectPath);
      
      const projectId = this.generateProjectId(projectPath, projectName);
      const files = await this.scanDirectory(projectPath);
      
      const stats = this.calculateStats(files);
      
      const project: Project = {
        id: projectId,
        name: projectName,
        path: projectPath,
        files,
        stats,
        indexed: new Date()
      };
      
      this.projects.set(projectId, project);
      console.log(`[SimpleProject] Indexed ${files.length} files in project ${projectName}`);
      
      return project;
      
    } catch (error) {
      console.error(`[SimpleProject] Failed to index project:`, error);
      throw new Error(`Cannot access project directory: ${projectPath}`);
    }
  }
  
  /**
   * Получает проект по ID
   */
  getProject(projectId: string): Project | null {
    return this.projects.get(projectId) || null;
  }
  
  /**
   * Получает все проекты
   */
  getAllProjects(): Project[] {
    return Array.from(this.projects.values())
      .sort((a, b) => b.indexed.getTime() - a.indexed.getTime());
  }
  
  /**
   * Получает содержимое файла
   */
  async getFileContent(projectId: string, fileId: string): Promise<string | null> {
    const project = this.projects.get(projectId);
    if (!project) return null;
    
    const file = project.files.find(f => f.id === fileId);
    if (!file) return null;
    
    const cacheKey = `${projectId}:${fileId}`;
    
    // Проверяем кэш
    if (this.fileContents.has(cacheKey)) {
      return this.fileContents.get(cacheKey)!;
    }
    
    try {
      const fullPath = path.join(project.path, file.path);
      const content = await fs.readFile(fullPath, 'utf-8');
      
      // Кэшируем содержимое
      this.fileContents.set(cacheKey, content);
      
      return content;
    } catch (error) {
      console.error(`[SimpleProject] Failed to read file:`, error);
      return null;
    }
  }
  
  /**
   * Сохраняет изменения в файл
   */
  async saveFileContent(projectId: string, fileId: string, content: string): Promise<boolean> {
    const project = this.projects.get(projectId);
    if (!project) return false;
    
    const file = project.files.find(f => f.id === fileId);
    if (!file) return false;
    
    try {
      const fullPath = path.join(project.path, file.path);
      await fs.writeFile(fullPath, content, 'utf-8');
      
      // Обновляем кэш
      const cacheKey = `${projectId}:${fileId}`;
      this.fileContents.set(cacheKey, content);
      
      // Обновляем метаданные файла
      file.lastModified = new Date();
      file.size = Buffer.byteLength(content, 'utf-8');
      
      console.log(`[SimpleProject] Saved file: ${file.name}`);
      return true;
    } catch (error) {
      console.error(`[SimpleProject] Failed to save file:`, error);
      return false;
    }
  }
  
  /**
   * Создает новый файл в проекте
   */
  async createFile(projectId: string, filePath: string, content: string = ''): Promise<ProjectFile | null> {
    const project = this.projects.get(projectId);
    if (!project) return null;
    
    try {
      const fullPath = path.join(project.path, filePath);
      
      // Создаем директории если нужно
      const dir = path.dirname(fullPath);
      await fs.mkdir(dir, { recursive: true });
      
      // Создаем файл
      await fs.writeFile(fullPath, content, 'utf-8');
      
      // Добавляем в индекс
      const newFile = this.createFileInfo(filePath, project.path);
      if (newFile) {
        project.files.push(newFile);
        project.stats = this.calculateStats(project.files);
        
        // Кэшируем содержимое
        const cacheKey = `${projectId}:${newFile.id}`;
        this.fileContents.set(cacheKey, content);
        
        console.log(`[SimpleProject] Created file: ${filePath}`);
        return newFile;
      }
      
      return null;
    } catch (error) {
      console.error(`[SimpleProject] Failed to create file:`, error);
      return null;
    }
  }
  
  /**
   * Удаляет файл из проекта
   */
  async deleteFile(projectId: string, fileId: string): Promise<boolean> {
    const project = this.projects.get(projectId);
    if (!project) return false;
    
    const fileIndex = project.files.findIndex(f => f.id === fileId);
    if (fileIndex === -1) return false;
    
    const file = project.files[fileIndex];
    
    try {
      const fullPath = path.join(project.path, file.path);
      await fs.unlink(fullPath);
      
      // Удаляем из индекса
      project.files.splice(fileIndex, 1);
      project.stats = this.calculateStats(project.files);
      
      // Удаляем из кэша
      const cacheKey = `${projectId}:${fileId}`;
      this.fileContents.delete(cacheKey);
      
      console.log(`[SimpleProject] Deleted file: ${file.name}`);
      return true;
    } catch (error) {
      console.error(`[SimpleProject] Failed to delete file:`, error);
      return false;
    }
  }
  
  /**
   * Поиск файлов по имени или содержимому
   */
  searchFiles(projectId: string, query: string): ProjectFile[] {
    const project = this.projects.get(projectId);
    if (!project) return [];
    
    const lowerQuery = query.toLowerCase();
    
    return project.files.filter(file => {
      // Поиск по имени файла
      if (file.name.toLowerCase().includes(lowerQuery)) return true;
      if (file.path.toLowerCase().includes(lowerQuery)) return true;
      
      return false;
    });
  }
  
  /**
   * Удаляет проект из индекса
   */
  removeProject(projectId: string): boolean {
    const project = this.projects.get(projectId);
    if (!project) return false;
    
    // Очищаем кэш файлов проекта
    project.files.forEach(file => {
      const cacheKey = `${projectId}:${file.id}`;
      this.fileContents.delete(cacheKey);
    });
    
    this.projects.delete(projectId);
    console.log(`[SimpleProject] Removed project: ${project.name}`);
    return true;
  }
  
  // Приватные методы
  
  private async scanDirectory(dirPath: string, basePath: string = dirPath): Promise<ProjectFile[]> {
    const files: ProjectFile[] = [];
    
    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });
      
      for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name);
        const relativePath = path.relative(basePath, fullPath);
        
        // Пропускаем системные папки
        if (this.shouldSkip(entry.name)) continue;
        
        if (entry.isDirectory()) {
          // Рекурсивно сканируем папки
          const subFiles = await this.scanDirectory(fullPath, basePath);
          files.push(...subFiles);
        } else if (entry.isFile()) {
          const fileInfo = this.createFileInfo(relativePath, basePath);
          if (fileInfo) {
            files.push(fileInfo);
          }
        }
      }
    } catch (error) {
      console.warn(`[SimpleProject] Cannot scan directory ${dirPath}:`, error);
    }
    
    return files;
  }
  
  private createFileInfo(relativePath: string, projectPath: string): ProjectFile | null {
    try {
      const fullPath = path.join(projectPath, relativePath);
      const stats = fsSync.statSync(fullPath);
      
      // Пропускаем слишком большие файлы
      if (stats.size > 10 * 1024 * 1024) return null; // 10MB
      
      const name = path.basename(relativePath);
      const extension = path.extname(name).toLowerCase();
      
      return {
        id: this.generateFileId(relativePath),
        path: relativePath,
        name,
        extension,
        language: this.detectLanguage(extension),
        size: stats.size,
        lastModified: stats.mtime
      };
    } catch (error) {
      return null;
    }
  }
  
  private shouldSkip(name: string): boolean {
    const skipPatterns = [
      'node_modules', '.git', 'dist', 'build', '.next', 'coverage',
      '.nyc_output', '.cache', 'tmp', 'temp', '.DS_Store', 'Thumbs.db'
    ];
    
    return skipPatterns.some(pattern => name.includes(pattern)) ||
           name.startsWith('.');
  }
  
  private detectLanguage(extension: string): string {
    const langMap: Record<string, string> = {
      '.js': 'javascript',
      '.jsx': 'javascript',
      '.ts': 'typescript',
      '.tsx': 'typescript',
      '.py': 'python',
      '.java': 'java',
      '.cpp': 'cpp',
      '.c': 'c',
      '.cs': 'csharp',
      '.php': 'php',
      '.rb': 'ruby',
      '.go': 'go',
      '.rs': 'rust',
      '.html': 'html',
      '.css': 'css',
      '.scss': 'scss',
      '.json': 'json',
      '.yaml': 'yaml',
      '.yml': 'yaml',
      '.xml': 'xml',
      '.md': 'markdown'
    };
    
    return langMap[extension] || 'text';
  }
  
  private calculateStats(files: ProjectFile[]) {
    const languages: Record<string, number> = {};
    let totalSize = 0;
    
    files.forEach(file => {
      languages[file.language] = (languages[file.language] || 0) + 1;
      totalSize += file.size;
    });
    
    return {
      totalFiles: files.length,
      totalSize,
      languages
    };
  }
  
  private generateProjectId(projectPath: string, projectName: string): string {
    return createHash('sha256')
      .update(projectPath + projectName)
      .digest('hex')
      .substring(0, 16);
  }
  
  private generateFileId(filePath: string): string {
    return createHash('sha256')
      .update(filePath)
      .digest('hex')
      .substring(0, 12);
  }
}

// Singleton instance
export const simpleProject = new SimpleProjectService();