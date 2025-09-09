import { readFile, writeFile, mkdir } from 'fs/promises';
import { dirname, join } from 'path';
import { existsSync } from 'fs';

export interface FileOperationResult {
  success: boolean;
  content?: string;
  error?: string;
}

export class FileOperations {
  public name: string = 'file_operations';

  async readFile(filePath: string): Promise<string> {
    try {
      console.log(`[FileOperations] Reading file: ${filePath}`);
      
      const content = await readFile(filePath, 'utf-8');
      
      console.log(`[FileOperations] File read successfully, size: ${content.length} chars`);
      
      return content;
    } catch (error) {
      console.error('[FileOperations] Error reading file:', error);
      throw new Error(`Failed to read file ${filePath}: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async writeFile(filePath: string, content: string): Promise<void> {
    try {
      console.log(`[FileOperations] Writing file: ${filePath}, size: ${content.length} chars`);
      
      // Создаем директорию если не существует
      const dir = dirname(filePath);
      if (!existsSync(dir)) {
        await mkdir(dir, { recursive: true });
        console.log(`[FileOperations] Created directory: ${dir}`);
      }
      
      await writeFile(filePath, content, 'utf-8');
      
      console.log('[FileOperations] File written successfully');
    } catch (error) {
      console.error('[FileOperations] Error writing file:', error);
      throw new Error(`Failed to write file ${filePath}: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async createFile(filePath: string, content: string): Promise<void> {
    return this.writeFile(filePath, content);
  }

  async deleteFile(filePath: string): Promise<void> {
    try {
      console.log(`[FileOperations] Deleting file: ${filePath}`);
      
      const { unlink } = await import('fs/promises');
      await unlink(filePath);
      
      console.log('[FileOperations] File deleted successfully');
    } catch (error) {
      console.error('[FileOperations] Error deleting file:', error);
      throw new Error(`Failed to delete file ${filePath}: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async createDirectory(dirPath: string): Promise<void> {
    try {
      console.log(`[FileOperations] Creating directory: ${dirPath}`);
      
      await mkdir(dirPath, { recursive: true });
      
      console.log('[FileOperations] Directory created successfully');
    } catch (error) {
      console.error('[FileOperations] Error creating directory:', error);
      throw new Error(`Failed to create directory ${dirPath}: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async listDirectory(dirPath: string): Promise<string[]> {
    try {
      console.log(`[FileOperations] Listing directory: ${dirPath}`);
      
      const { readdir } = await import('fs/promises');
      const items = await readdir(dirPath);
      
      console.log(`[FileOperations] Found ${items.length} items`);
      
      return items;
    } catch (error) {
      console.error('[FileOperations] Error listing directory:', error);
      throw new Error(`Failed to list directory ${dirPath}: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async fileExists(filePath: string): Promise<boolean> {
    try {
      const { access } = await import('fs/promises');
      await access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  async getFileInfo(filePath: string): Promise<{
    exists: boolean;
    size?: number;
    modified?: Date;
  }> {
    try {
      const { stat } = await import('fs/promises');
      const stats = await stat(filePath);
      
      return {
        exists: true,
        size: stats.size,
        modified: stats.mtime
      };
    } catch (error) {
      return {
        exists: false
      };
    }
  }
}

// Export singleton
export const fileOperations = new FileOperations();

// Export individual functions for backward compatibility
export const {
  readFile: file_read,
  writeFile: file_write,
  createFile: file_create,
  deleteFile: file_delete,
  createDirectory: directory_create,
  listDirectory: directory_list,
  fileExists: file_exists,
  getFileInfo: file_info
} = fileOperations;
