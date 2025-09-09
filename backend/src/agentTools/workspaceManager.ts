import { exec } from 'child_process';
import { promisify } from 'util';
import { readdir, stat } from 'fs/promises';
import { join } from 'path';

const execAsync = promisify(exec);

export interface ProjectStructure {
  name: string;
  path: string;
  type: 'file' | 'directory';
  children?: ProjectStructure[];
}

export interface CommandResult {
  output: string;
  exitCode: number;
}

export class WorkspaceManager {
  public name: string = 'workspace_manager';

  async indexProject(projectPath: string, projectName?: string): Promise<{
    projectId: string;
    fileCount: number;
  }> {
    try {
      console.log(`[WorkspaceManager] Indexing project: ${projectPath}`);
      
      const projectId = Date.now().toString();
      const fileCount = await this.countFiles(projectPath);
      
      console.log(`[WorkspaceManager] Found ${fileCount} files`);
      
      return {
        projectId,
        fileCount
      };
    } catch (error) {
      console.error('[WorkspaceManager] Error indexing project:', error);
      throw error;
    }
  }

  async getProjectStructure(projectPath: string): Promise<ProjectStructure[]> {
    try {
      console.log(`[WorkspaceManager] Getting structure for: ${projectPath}`);
      
      const items = await readdir(projectPath);
      const structure: ProjectStructure[] = [];
      
      for (const item of items) {
        const itemPath = join(projectPath, item);
        const itemStat = await stat(itemPath);
        
        const structureItem: ProjectStructure = {
          name: item,
          path: itemPath,
          type: itemStat.isDirectory() ? 'directory' : 'file'
        };
        
        if (itemStat.isDirectory() && !item.startsWith('.') && item !== 'node_modules') {
          try {
            structureItem.children = await this.getProjectStructure(itemPath);
          } catch (error) {
            console.warn(`[WorkspaceManager] Cannot read directory ${itemPath}:`, error);
          }
        }
        
        structure.push(structureItem);
      }
      
      return structure;
    } catch (error) {
      console.error('[WorkspaceManager] Error getting project structure:', error);
      throw error;
    }
  }

  async executeCommand(command: string, workingDirectory?: string): Promise<CommandResult> {
    try {
      console.log(`[WorkspaceManager] Executing command: ${command}`);
      
      const options = workingDirectory ? { cwd: workingDirectory } : {};
      
      const { stdout, stderr } = await execAsync(command, options);
      
      const output = stdout + (stderr ? `\nErrors:\n${stderr}` : '');
      const exitCode = 0; // Успешное выполнение
      
      console.log(`[WorkspaceManager] Command completed with exit code: ${exitCode}`);
      
      return {
        output: output.trim(),
        exitCode
      };
    } catch (error: any) {
      console.error('[WorkspaceManager] Command execution error:', error);
      
      const output = error.stdout || '' + (error.stderr || '');
      const exitCode = error.code || 1;
      
      return {
        output: output.trim() || `Command failed with exit code: ${exitCode}`,
        exitCode
      };
    }
  }

  private async countFiles(dirPath: string): Promise<number> {
    try {
      let count = 0;
      const items = await readdir(dirPath);
      
      for (const item of items) {
        if (item.startsWith('.') || item === 'node_modules') continue;
        
        const itemPath = join(dirPath, item);
        const itemStat = await stat(itemPath);
        
        if (itemStat.isFile()) {
          count++;
        } else if (itemStat.isDirectory()) {
          count += await this.countFiles(itemPath);
        }
      }
      
      return count;
    } catch (error) {
      console.warn(`[WorkspaceManager] Error counting files in ${dirPath}:`, error);
      return 0;
    }
  }
}

// Export singleton
export const workspaceManager = new WorkspaceManager();
