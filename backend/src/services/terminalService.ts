// 💻 СЕРВИС ДЛЯ SHARED TERMINAL

import { spawn, exec, ChildProcess } from 'child_process';
import { v4 as uuidv4 } from 'uuid';

export interface TerminalSession {
  id: string;
  pid: number | undefined;
  cwd: string;
  process?: ChildProcess;
  isActive: boolean;
  created: Date;
  lastActivity: Date;
}

export interface CommandResult {
  success: boolean;
  output: string;
  error?: string;
  exitCode?: number;
  duration: number;
}

/**
 * Сервис для управления терминальными сессиями
 * Позволяет агенту выполнять команды в проектной директории
 */
export class TerminalService {
  private sessions = new Map<string, TerminalSession>();
  private defaultShell = process.platform === 'win32' ? 'cmd.exe' : '/bin/bash';
  
  /**
   * Создает новую терминальную сессию
   */
  createSession(workingDirectory: string = process.cwd()): TerminalSession {
    const sessionId = uuidv4();
    
    const session: TerminalSession = {
      id: sessionId,
      pid: undefined,
      cwd: workingDirectory,
      isActive: true,
      created: new Date(),
      lastActivity: new Date()
    };
    
    this.sessions.set(sessionId, session);
    console.log(`[Terminal] Created session ${sessionId} in ${workingDirectory}`);
    
    return session;
  }
  
  /**
   * Выполняет команду в указанной сессии
   */
  async executeCommand(
    sessionId: string, 
    command: string, 
    timeout: number = 30000
  ): Promise<CommandResult> {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error(`Terminal session ${sessionId} not found`);
    }
    
    const startTime = Date.now();
    console.log(`[Terminal] Executing: ${command} in ${session.cwd}`);
    
    return new Promise((resolve) => {
      const childProcess = exec(
        command,
        {
          cwd: session.cwd,
          timeout,
          maxBuffer: 1024 * 1024 // 1MB buffer
        },
        (error, stdout, stderr) => {
          const duration = Date.now() - startTime;
          session.lastActivity = new Date();
          
          if (error) {
            console.warn(`[Terminal] Command failed: ${error.message}`);
            resolve({
              success: false,
              output: stdout || '',
              error: stderr || error.message,
              exitCode: error.code,
              duration
            });
          } else {
            console.log(`[Terminal] Command completed in ${duration}ms`);
            resolve({
              success: true,
              output: stdout || '',
              error: stderr || '',
              duration
            });
          }
        }
      );
      
      session.process = childProcess;
      session.pid = childProcess.pid;
    });
  }
  
  /**
   * Выполняет команду с изменением рабочей директории
   */
  async executeInDirectory(
    sessionId: string,
    command: string,
    directory: string
  ): Promise<CommandResult> {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error(`Terminal session ${sessionId} not found`);
    }
    
    // Временно меняем директорию для выполнения команды
    const originalCwd = session.cwd;
    session.cwd = directory;
    
    try {
      const result = await this.executeCommand(sessionId, command);
      return result;
    } finally {
      // Возвращаем исходную директорию
      session.cwd = originalCwd;
    }
  }
  
  /**
   * Изменяет рабочую директорию сессии
   */
  async changeDirectory(sessionId: string, path: string): Promise<CommandResult> {
    const result = await this.executeCommand(sessionId, `cd "${path}" && pwd`);
    
    if (result.success) {
      const session = this.sessions.get(sessionId);
      if (session) {
        session.cwd = path;
        console.log(`[Terminal] Changed directory to: ${path}`);
      }
    }
    
    return result;
  }
  
  /**
   * Получает текущую рабочую директорию сессии
   */
  getCurrentDirectory(sessionId: string): string | null {
    const session = this.sessions.get(sessionId);
    return session?.cwd || null;
  }
  
  /**
   * Получает информацию о сессии
   */
  getSession(sessionId: string): TerminalSession | null {
    return this.sessions.get(sessionId) || null;
  }
  
  /**
   * Получает все активные сессии
   */
  getActiveSessions(): TerminalSession[] {
    return Array.from(this.sessions.values())
      .filter(session => session.isActive)
      .sort((a, b) => b.lastActivity.getTime() - a.lastActivity.getTime());
  }
  
  /**
   * Завершает терминальную сессию
   */
  terminateSession(sessionId: string): boolean {
    const session = this.sessions.get(sessionId);
    if (!session) return false;
    
    if (session.process && !session.process.killed) {
      session.process.kill('SIGTERM');
    }
    
    session.isActive = false;
    this.sessions.delete(sessionId);
    
    console.log(`[Terminal] Terminated session ${sessionId}`);
    return true;
  }
  
  /**
   * Прерывает выполнение текущей команды в сессии
   */
  interruptCommand(sessionId: string): boolean {
    const session = this.sessions.get(sessionId);
    if (!session || !session.process) return false;
    
    session.process.kill('SIGINT');
    console.log(`[Terminal] Interrupted command in session ${sessionId}`);
    return true;
  }
  
  /**
   * Очищает неактивные сессии (старше 1 часа)
   */
  cleanupSessions(): void {
    const oneHourAgo = Date.now() - (60 * 60 * 1000);
    let cleanedCount = 0;
    
    for (const [sessionId, session] of this.sessions.entries()) {
      if (session.lastActivity.getTime() < oneHourAgo) {
        this.terminateSession(sessionId);
        cleanedCount++;
      }
    }
    
    if (cleanedCount > 0) {
      console.log(`[Terminal] Cleaned up ${cleanedCount} inactive sessions`);
    }
  }
  
  /**
   * Получает статус системы терминалов
   */
  getStatus(): {
    activeSessions: number;
    totalSessions: number;
    oldestSession: Date | null;
    systemInfo: {
      platform: string;
      shell: string;
      cwd: string;
    };
  } {
    const activeSessions = this.getActiveSessions();
    
    return {
      activeSessions: activeSessions.length,
      totalSessions: this.sessions.size,
      oldestSession: activeSessions.length > 0 
        ? activeSessions[activeSessions.length - 1].created 
        : null,
      systemInfo: {
        platform: process.platform,
        shell: this.defaultShell,
        cwd: process.cwd()
      }
    };
  }
  
  /**
   * Выполняет команды для специфичных инструментов разработки
   */
  async runDevelopmentCommand(
    sessionId: string,
    command: 'npm install' | 'npm run dev' | 'npm run build' | 'git status' | 'git add .' | string
  ): Promise<CommandResult> {
    // Специальная обработка для команд разработки
    const developmentCommands: Record<string, string> = {
      'npm install': 'npm install --no-optional',
      'npm run dev': 'npm run dev',
      'npm run build': 'npm run build',
      'git status': 'git status --porcelain',
      'git add .': 'git add .'
    };
    
    const actualCommand = developmentCommands[command] || command;
    
    console.log(`[Terminal] Running development command: ${command}`);
    return this.executeCommand(sessionId, actualCommand, 120000); // 2 минуты timeout
  }
}

// Singleton instance
export const terminalService = new TerminalService();

// Автоочистка каждые 30 минут
setInterval(() => {
  terminalService.cleanupSessions();
}, 30 * 60 * 1000);