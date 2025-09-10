import { fileOperations } from '../../agentTools/fileOperations';
import { workspaceManager } from '../../agentTools/workspaceManager';
import { WebOperations } from '../../agentTools/webOperations';

// Определяем интерфейс для инструмента
export interface Tool {
  name: string;
  description: string;
  execute: (args: any) => Promise<any>;
}

class ToolRegistry {
  private tools: Map<string, Tool> = new Map();

  constructor() {
    this.registerFileTools();
    this.registerWorkspaceTools();
    this.registerWebTools();
  }

  private registerFileTools() {
    this.register({
      name: 'readFile',
      description: 'Читает содержимое файла по указанному пути.',
      execute: (args: { path: string }) => fileOperations.readFile(args.path),
    });
    this.register({
      name: 'writeFile',
      description: 'Записывает содержимое в файл по указанному пути. Если файла нет, он будет создан.',
      execute: (args: { path: string; content: string }) => fileOperations.writeFile(args.path, args.content),
    });
    this.register({
        name: 'deleteFile',
        description: 'Удаляет файл по указанному пути.',
        execute: (args: { path: string }) => fileOperations.deleteFile(args.path),
    });
    this.register({
        name: 'listDirectory',
        description: 'Возвращает список файлов и папок в указанной директории.',
        execute: (args: { path: string }) => fileOperations.listDirectory(args.path),
    });
  }

  private registerWorkspaceTools() {
    this.register({
      name: 'executeCommand',
      description: 'Выполняет команду в терминале. Возвращает stdout и stderr.',
      execute: (args: { command: string; workingDirectory?: string }) =>
        workspaceManager.executeCommand(args.command, args.workingDirectory),
    });
    this.register({
        name: 'getProjectStructure',
        description: 'Возвращает структуру проекта в виде дерева.',
        execute: (args: { path: string }) => workspaceManager.getProjectStructure(args.path),
    });
  }

  private registerWebTools() {
    const webOps = new WebOperations();
    this.register({
        name: 'search_web',
        description: 'Ищет информацию в интернете по заданному запросу. (Пока не реализовано)',
        execute: (args: any) => webOps.search_web(args, {} as any),
    });
  }

  register(tool: Tool) {
    this.tools.set(tool.name, tool);
  }

  get(name: string): Tool | undefined {
    return this.tools.get(name);
  }

  getAll(): Tool[] {
    return Array.from(this.tools.values());
  }
}

class ToolExecutor {
    async execute(toolName: string, args: any): Promise<string> {
        const tool = toolRegistry.get(toolName);
        if (!tool) {
            return `Ошибка: Инструмент "${toolName}" не найден.`;
        }
        try {
            const result = await tool.execute(args);
            return typeof result === 'string' ? result : JSON.stringify(result, null, 2);
        } catch (error) {
            console.error(`Ошибка выполнения инструмента ${toolName}:`, error);
            return `Ошибка: ${error instanceof Error ? error.message : 'Неизвестная ошибка'}`;
        }
    }
}

export const toolRegistry = new ToolRegistry();
export const toolExecutor = new ToolExecutor();