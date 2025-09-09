import express from 'express';
import { fileOperations } from '../agentTools/fileOperations';
import { workspaceManager } from '../agentTools/workspaceManager';
import WebOperations from '../agentTools/webOperations';

const router = express.Router();
const webOperations = new WebOperations();

// GET /api/tools - получить список доступных инструментов
router.get('/', async (req, res) => {
  try {
    const tools = [
      {
        id: 'file_read',
        name: 'Read File',
        description: 'Чтение содержимого файла',
        category: 'file_operations',
        enabled: true,
        parameters: {
          filePath: { type: 'string', required: true, description: 'Путь к файлу' }
        }
      },
      {
        id: 'file_write',
        name: 'Write File',
        description: 'Запись содержимого в файл',
        category: 'file_operations',
        enabled: true,
        parameters: {
          filePath: { type: 'string', required: true, description: 'Путь к файлу' },
          content: { type: 'string', required: true, description: 'Содержимое для записи' }
        }
      },
      {
        id: 'file_create',
        name: 'Create File',
        description: 'Создание нового файла',
        category: 'file_operations',
        enabled: true,
        parameters: {
          filePath: { type: 'string', required: true, description: 'Путь к файлу' },
          content: { type: 'string', required: false, description: 'Начальное содержимое' }
        }
      },
      {
        id: 'file_delete',
        name: 'Delete File',
        description: 'Удаление файла',
        category: 'file_operations',
        enabled: true,
        parameters: {
          filePath: { type: 'string', required: true, description: 'Путь к файлу' }
        }
      },
      {
        id: 'directory_create',
        name: 'Create Directory',
        description: 'Создание директории',
        category: 'file_operations',
        enabled: true,
        parameters: {
          dirPath: { type: 'string', required: true, description: 'Путь к директории' }
        }
      },
      {
        id: 'directory_list',
        name: 'List Directory',
        description: 'Просмотр содержимого директории',
        category: 'file_operations',
        enabled: true,
        parameters: {
          dirPath: { type: 'string', required: true, description: 'Путь к директории' }
        }
      },
      {
        id: 'file_exists',
        name: 'Check File Exists',
        description: 'Проверка существования файла',
        category: 'file_operations',
        enabled: true,
        parameters: {
          filePath: { type: 'string', required: true, description: 'Путь к файлу' }
        }
      },
      {
        id: 'project_index',
        name: 'Index Project',
        description: 'Индексация проекта для workspace',
        category: 'workspace',
        enabled: true,
        parameters: {
          projectPath: { type: 'string', required: true, description: 'Путь к проекту' },
          projectName: { type: 'string', required: false, description: 'Имя проекта' }
        }
      },
      {
        id: 'project_structure',
        name: 'Get Project Structure',
        description: 'Получение структуры проекта',
        category: 'workspace',
        enabled: true,
        parameters: {
          projectPath: { type: 'string', required: true, description: 'Путь к проекту' }
        }
      },
      {
        id: 'execute_command',
        name: 'Execute Command',
        description: 'Выполнение системной команды',
        category: 'workspace',
        enabled: true,
        parameters: {
          command: { type: 'string', required: true, description: 'Команда для выполнения' },
          workingDirectory: { type: 'string', required: false, description: 'Рабочая директория' }
        }
      },
      {
        id: 'download_file',
        name: 'Download File',
        description: 'Загрузка файла по URL',
        category: 'web_operations',
        enabled: true,
        parameters: {
          url: { type: 'string', required: true, description: 'URL для загрузки' },
          filename: { type: 'string', required: false, description: 'Имя файла' },
          destination: { type: 'string', required: false, description: 'Путь назначения' },
          maxSize: { type: 'number', required: false, description: 'Максимальный размер (байты)' },
          timeout: { type: 'number', required: false, description: 'Таймаут (мс)' },
          overwrite: { type: 'boolean', required: false, description: 'Перезаписать если существует' }
        }
      },
      {
        id: 'search_web',
        name: 'Web Search',
        description: 'Поиск в интернете',
        category: 'web_operations',
        enabled: false, // Пока не реализовано
        parameters: {
          query: { type: 'string', required: true, description: 'Поисковый запрос' },
          limit: { type: 'number', required: false, description: 'Лимит результатов' }
        }
      }
    ];

    res.json({ 
      success: true,
      tools,
      count: tools.length
    });
  } catch (error) {
    console.error('Error getting tools:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to get tools',
      details: error instanceof Error ? error.message : String(error)
    });
  }
});

// POST /api/tools/execute - выполнить инструмент
router.post('/execute', async (req, res) => {
  try {
    const { toolId, parameters, context = {} } = req.body;

    if (!toolId) {
      return res.status(400).json({
        success: false,
        error: 'Tool ID is required'
      });
    }

    let result;
    const toolContext = {
      userId: context.userId || 'anonymous',
      sessionId: context.sessionId || 'default',
      agentId: context.agentId || 'default',
      maxExecutionTime: context.maxExecutionTime || 30000
    };

    // Выполнение конкретных инструментов
    switch (toolId) {
      case 'file_read':
        result = await fileOperations.readFile(parameters.filePath);
        break;

      case 'file_write':
        await fileOperations.writeFile(parameters.filePath, parameters.content);
        result = { success: true, message: 'File written successfully' };
        break;

      case 'file_create':
        await fileOperations.createFile(parameters.filePath, parameters.content || '');
        result = { success: true, message: 'File created successfully' };
        break;

      case 'file_delete':
        await fileOperations.deleteFile(parameters.filePath);
        result = { success: true, message: 'File deleted successfully' };
        break;

      case 'directory_create':
        await fileOperations.createDirectory(parameters.dirPath);
        result = { success: true, message: 'Directory created successfully' };
        break;

      case 'directory_list':
        result = await fileOperations.listDirectory(parameters.dirPath);
        break;

      case 'file_exists':
        result = await fileOperations.fileExists(parameters.filePath);
        break;

      case 'project_index':
        result = await workspaceManager.indexProject(parameters.projectPath, parameters.projectName);
        break;

      case 'project_structure':
        result = await workspaceManager.getProjectStructure(parameters.projectPath);
        break;

      case 'execute_command':
        result = await workspaceManager.executeCommand(parameters.command, parameters.workingDirectory);
        break;

      case 'download_file':
        result = await WebOperations.downloadFile(parameters, toolContext);
        break;

      case 'search_web':
        result = await webOperations.search_web(parameters, toolContext);
        break;

      default:
        throw new Error(`Unknown tool: ${toolId}`);
    }

    res.json({
      success: true,
      result,
      toolId,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Error executing tool:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to execute tool',
      details: error instanceof Error ? error.message : String(error),
      toolId: req.body.toolId
    });
  }
});

export default router;