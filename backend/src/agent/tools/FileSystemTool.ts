import * as fs from 'fs/promises';
import * as path from 'path';
import { Tool } from './ToolRegistry';

/**
 * Инструмент для работы с файловой системой. Позволяет читать, писать и листить файлы.
 */
export class FileSystemTool implements Tool {
  name = 'fileSystem';
  description = 'Инструмент для работы с файловой системой. Позволяет читать, писать и листить файлы.';

  async execute(args: { operation: string; path: string; content?: string }): Promise<string> {
    const { operation, path: relativePath, content } = args;
    const fullPath = path.resolve(process.cwd(), relativePath);

    // Basic security check
    if (!fullPath.startsWith(process.cwd())) {
      return 'Ошибка: Запрещено выходить за пределы рабочей директории.';
    }

    switch (operation) {
      case 'readFile':
        return this.readFile(fullPath);
      case 'writeFile':
        if (content === undefined) {
          return 'Ошибка: Для операции writeFile требуется контент.';
        }
        return this.writeFile(fullPath, content);
      case 'listFiles':
        return this.listFiles(fullPath);
      default:
        return `Ошибка: Неизвестная операция "${operation}". Доступные операции: readFile, writeFile, listFiles.`;
    }
  }

  private async readFile(path: string): Promise<string> {
    try {
      return await fs.readFile(path, 'utf-8');
    } catch (error) {
      if (error instanceof Error) {
        return `Ошибка чтения файла: ${error.message}`;
      }
      return 'Произошла неизвестная ошибка при чтении файла.';
    }
  }

  private async writeFile(path: string, content: string): Promise<string> {
    try {
      await fs.writeFile(path, content, 'utf-8');
      return `Файл успешно записан: ${path}`;
    } catch (error) {
      if (error instanceof Error) {
        return `Ошибка записи файла: ${error.message}`;
      }
      return 'Произошла неизвестная ошибка при записи файла.';
    }
  }

  private async listFiles(path: string): Promise<string> {
    try {
      const files = await fs.readdir(path);
      return files.join('\n');
    } catch (error) {
      if (error instanceof Error) {
        return `Ошибка листинга файлов: ${error.message}`;
      }
      return 'Произошла неизвестная ошибка при листинге файлов.';
    }
  }
}