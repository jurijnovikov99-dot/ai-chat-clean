import { Planner } from './Planner';
import { feedbackService, FeedbackData } from '../services/FeedbackService';
import { unifiedMemorySystem } from '../services/UnifiedMemorySystem';
import { Supervisor } from './Supervisor';
import { Worker } from './Worker';

class Orchestrator {
  private planner = new Planner();
  private worker = new Worker();
  private supervisor = new Supervisor();
  private memory = unifiedMemorySystem;
  private lastSupervisionResult: any = null;

  private log(message: string) {
    console.log(`[Orchestrator] ${message}`);
  }

  async runTask(task: string, userId: string): Promise<{ finalAnswer: string }> {
    this.log('Запуск задачи...');
    const plan = await this.planner.createPlan(task);
    this.log(`План создан: ${JSON.stringify(plan, null, 2)}`);

    if (!plan || !plan.actions || plan.actions.length === 0) {
      this.log('План не содержит действий. Завершение задачи.');
      return { finalAnswer: 'Не удалось составить план для выполнения задачи.' };
    }

    for (let i = 0; i < plan.actions.length; i++) {
      const step = plan.actions[i];
      this.log(`Исполнение шага: ${step.tool} с аргументами ${JSON.stringify(step.args)}`);
      const result = await this.worker.execute(step.tool, step.args);
      this.log(`Результат шага: ${result}`);

      const feedbackData: FeedbackData = {
        userId,
        taskId: 'some-task-id', // TODO: Generate a real task ID
        step: i,
        tool: step.tool,
        args: step.args,
        result,
        timestamp: new Date(),
      };
      await feedbackService.collect(feedbackData);

      await this.memory.saveTaskStep({
        userId,
        taskId: 'some-task-id', // TODO: Generate a real task ID
        stepIndex: i,
        stepData: {
          tool: step.tool,
          args: step.args,
          result,
        },
      });

      this.lastSupervisionResult = await this.supervisor.supervise(
        task,
        JSON.stringify(plan),
        result
      );
      if (!this.lastSupervisionResult.shouldContinue) {
        this.log('Остановка задачи по указанию Supervisor.');
        break;
      }
    }

    const finalAnswer = this.lastSupervisionResult?.finalAnswer || 'Задача выполнена, но окончательный ответ не был сформирован.';
    this.log(`Задача завершена. Финальный ответ: ${finalAnswer}`);
    return { finalAnswer };
  }
}

export const orchestrator = new Orchestrator();