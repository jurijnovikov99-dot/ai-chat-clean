import { Plan } from './types';
import { toolExecutor } from './tools/ToolRegistry';

export class Worker {
  async execute(toolName: string, args: any): Promise<string> {
    console.log(`[Worker] Выполнение: ${toolName} с аргументами ${JSON.stringify(args)}`);
    try {
      const result = await toolExecutor.execute(toolName, args);
      return result;
    } catch (error) {
      const errorMessage = `Ошибка при выполнении инструмента ${toolName}: ${error instanceof Error ? error.message : 'Неизвестная ошибка'}`;
      console.error(`[Worker] ${errorMessage}`);
      return errorMessage;
    }
  }
}

export const worker = new Worker();