import { Router } from 'express';
import { workspaceManager } from '../agentTools/workspaceManager';
import { fileOperations } from '../agentTools/fileOperations';

const router = Router();

// Индексация проекта
router.post('/index', async (req, res) => {
  try {
    const { projectPath, projectName } = req.body;
    
    if (!projectPath) {
      return res.status(400).json({ error: 'Project path is required' });
    }

    console.log(`[Workspace] Indexing project: ${projectName || projectPath}`);
    
    // Индексация проекта
    const result = await workspaceManager.indexProject(projectPath, projectName);
    
    res.json({
      success: true,
      projectId: result.projectId,
      fileCount: result.fileCount,
      message: `Project indexed successfully: ${result.fileCount} files`
    });
  } catch (error) {
    console.error('Workspace index error:', error);
    res.status(500).json({ 
      error: 'Failed to index project',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Получить структуру проекта
router.get('/structure/:projectId', async (req, res) => {
  try {
    const { projectId } = req.params;
    
    const structure = await workspaceManager.getProjectStructure(projectId);
    
    res.json({
      success: true,
      structure
    });
  } catch (error) {
    console.error('Get structure error:', error);
    res.status(500).json({ 
      error: 'Failed to get project structure',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Чтение файла
router.post('/file/read', async (req, res) => {
  try {
    const { projectId, filePath } = req.body;
    
    if (!projectId || !filePath) {
      return res.status(400).json({ error: 'Project ID and file path are required' });
    }

    const content = await fileOperations.readFile(filePath);
    
    res.json({
      success: true,
      content,
      filePath
    });
  } catch (error) {
    console.error('Read file error:', error);
    res.status(500).json({ 
      error: 'Failed to read file',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Запись файла
router.post('/file/write', async (req, res) => {
  try {
    const { projectId, filePath, content } = req.body;
    
    if (!projectId || !filePath || content === undefined) {
      return res.status(400).json({ error: 'Project ID, file path and content are required' });
    }

    await fileOperations.writeFile(filePath, content);
    
    res.json({
      success: true,
      message: 'File written successfully',
      filePath
    });
  } catch (error) {
    console.error('Write file error:', error);
    res.status(500).json({ 
      error: 'Failed to write file',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Выполнить команду в терминале
router.post('/terminal', async (req, res) => {
  try {
    const { projectId, command, workingDirectory } = req.body;
    
    if (!projectId || !command) {
      return res.status(400).json({ error: 'Project ID and command are required' });
    }

    console.log(`[Workspace] Executing command: ${command}`);
    
    // Выполнение команды
    const result = await workspaceManager.executeCommand(command, workingDirectory);
    
    res.json({
      success: true,
      output: result.output,
      exitCode: result.exitCode,
      command
    });
  } catch (error) {
    console.error('Terminal command error:', error);
    res.status(500).json({ 
      error: 'Failed to execute command',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;
