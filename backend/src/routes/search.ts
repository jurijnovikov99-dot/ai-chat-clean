import { Router, Request, Response } from 'express';
import { meiliSearchService, SearchDocument } from '../services/meiliSearchService';

const router = Router();

// Search documents
router.post('/search', async (req: Request, res: Response) => {
  try {
    const { 
      query, 
      index, 
      limit = 20, 
      offset = 0, 
      attributesToRetrieve, 
      attributesToHighlight, 
      filter 
    } = req.body;

    if (!query || typeof query !== 'string') {
      return res.status(400).json({
        error: 'Query parameter is required and must be a string'
      });
    }

    const results = await meiliSearchService.searchDocuments(query, index, {
      limit,
      offset,
      attributesToRetrieve,
      attributesToHighlight,
      filter
    });

    res.json(results);
  } catch (error) {
    console.error('[Search] Error:', error);
    res.status(500).json({
      error: 'Search failed',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get all indexes
router.get('/indexes', async (req: Request, res: Response) => {
  try {
    const indexes = await meiliSearchService.getAllIndexes();
    res.json({ indexes });
  } catch (error) {
    console.error('[Search] Get indexes error:', error);
    res.status(500).json({
      error: 'Failed to get indexes',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Create index
router.post('/indexes', async (req: Request, res: Response) => {
  try {
    const { indexUid, primaryKey } = req.body;

    if (!indexUid || typeof indexUid !== 'string') {
      return res.status(400).json({
        error: 'indexUid parameter is required and must be a string'
      });
    }

    const result = await meiliSearchService.createIndex(indexUid, { primaryKey });
    res.json(result);
  } catch (error) {
    console.error('[Search] Create index error:', error);
    res.status(500).json({
      error: 'Failed to create index',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Delete index
router.delete('/indexes/:indexUid', async (req: Request, res: Response) => {
  try {
    const { indexUid } = req.params;
    const result = await meiliSearchService.deleteIndex(indexUid);
    res.json(result);
  } catch (error) {
    console.error('[Search] Delete index error:', error);
    res.status(500).json({
      error: 'Failed to delete index',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Add documents to index
router.post('/documents', async (req: Request, res: Response) => {
  try {
    const { documents, index } = req.body;

    if (!documents || !Array.isArray(documents)) {
      return res.status(400).json({
        error: 'documents parameter is required and must be an array'
      });
    }

    const result = await meiliSearchService.addDocuments(documents, index);
    res.json(result);
  } catch (error) {
    console.error('[Search] Add documents error:', error);
    res.status(500).json({
      error: 'Failed to add documents',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Update documents in index
router.put('/documents', async (req: Request, res: Response) => {
  try {
    const { documents, index } = req.body;

    if (!documents || !Array.isArray(documents)) {
      return res.status(400).json({
        error: 'documents parameter is required and must be an array'
      });
    }

    const result = await meiliSearchService.updateDocuments(documents, index);
    res.json(result);
  } catch (error) {
    console.error('[Search] Update documents error:', error);
    res.status(500).json({
      error: 'Failed to update documents',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Delete document from index
router.delete('/documents/:documentId', async (req: Request, res: Response) => {
  try {
    const { documentId } = req.params;
    const { index } = req.query;
    
    const result = await meiliSearchService.deleteDocument(documentId, index as string);
    res.json(result);
  } catch (error) {
    console.error('[Search] Delete document error:', error);
    res.status(500).json({
      error: 'Failed to delete document',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Delete multiple documents from index
router.delete('/documents', async (req: Request, res: Response) => {
  try {
    const { documentIds, index } = req.body;

    if (!documentIds || !Array.isArray(documentIds)) {
      return res.status(400).json({
        error: 'documentIds parameter is required and must be an array'
      });
    }

    const result = await meiliSearchService.deleteDocuments(documentIds, index);
    res.json(result);
  } catch (error) {
    console.error('[Search] Delete documents error:', error);
    res.status(500).json({
      error: 'Failed to delete documents',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get index statistics
router.get('/stats/:indexUid?', async (req: Request, res: Response) => {
  try {
    const { indexUid } = req.params;
    const stats = await meiliSearchService.getStats(indexUid);
    res.json(stats);
  } catch (error) {
    console.error('[Search] Get stats error:', error);
    res.status(500).json({
      error: 'Failed to get stats',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Wait for task completion
router.get('/tasks/:taskUid', async (req: Request, res: Response) => {
  try {
    const { taskUid } = req.params;
    const taskUidNumber = parseInt(taskUid);
    
    if (isNaN(taskUidNumber)) {
      return res.status(400).json({
        error: 'taskUid must be a valid number'
      });
    }
    
    const task = await meiliSearchService.waitForTask(taskUidNumber);
    res.json(task);
  } catch (error) {
    console.error('[Search] Wait for task error:', error);
    res.status(500).json({
      error: 'Failed to wait for task',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Health check
router.get('/health', async (req: Request, res: Response) => {
  try {
    const health = await meiliSearchService.health();
    res.json(health);
  } catch (error) {
    console.error('[Search] Health check error:', error);
    res.status(500).json({
      error: 'Health check failed',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;