import { MeiliSearch } from 'meilisearch';

export interface SearchDocument {
  id: string;
  content: string;
  title?: string;
  source?: string;
  metadata?: Record<string, any>;
}

export interface SearchResult {
  documents: SearchDocument[];
  query: string;
  indexUid: string;
  processingTimeMs: number;
  limit: number;
  offset: number;
  estimatedTotalHits: number;
}

export class MeiliSearchService {
  private client: MeiliSearch;
  private defaultIndex = 'documents';

  constructor() {
    const host = process.env.MEILISEARCH_HOST || 'localhost';
    const port = process.env.MEILISEARCH_PORT || '7700';
    const apiKey = process.env.MEILI_MASTER_KEY || 'fancy_master_key';
    
    this.client = new MeiliSearch({
      host: `http://${host}:${port}`,
      apiKey: apiKey,
    });

    console.log(`[MeiliSearchService] Initialized with host: http://${host}:${port}`);
  }

  async searchDocuments(
    query: string,
    indexUid?: string,
    options: {
      limit?: number;
      offset?: number;
      attributesToRetrieve?: string[];
      attributesToHighlight?: string[];
      filter?: string;
    } = {}
  ): Promise<SearchResult> {
    try {
      const index = this.client.index(indexUid || this.defaultIndex);
      
      const searchOptions = {
        limit: options.limit || 20,
        offset: options.offset || 0,
        attributesToRetrieve: options.attributesToRetrieve || ['*'],
        attributesToHighlight: options.attributesToHighlight || ['content', 'title'],
        filter: options.filter,
      };

      const results = await index.search(query, searchOptions);

      return {
        documents: results.hits as SearchDocument[],
        query,
        indexUid: indexUid || this.defaultIndex,
        processingTimeMs: results.processingTimeMs,
        limit: searchOptions.limit,
        offset: searchOptions.offset,
        estimatedTotalHits: results.estimatedTotalHits,
      };
    } catch (error) {
      console.error('[MeiliSearchService] Search error:', error);
      throw new Error(`Search failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async addDocuments(
    documents: SearchDocument[],
    indexUid?: string
  ): Promise<{ taskUid: number }> {
    try {
      const index = this.client.index(indexUid || this.defaultIndex);
      const task = await index.addDocuments(documents);
      
      console.log(`[MeiliSearchService] Added ${documents.length} documents to index ${indexUid || this.defaultIndex}`);
      return { taskUid: task.taskUid };
    } catch (error) {
      console.error('[MeiliSearchService] Add documents error:', error);
      throw new Error(`Failed to add documents: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async updateDocuments(
    documents: SearchDocument[],
    indexUid?: string
  ): Promise<{ taskUid: number }> {
    try {
      const index = this.client.index(indexUid || this.defaultIndex);
      const task = await index.updateDocuments(documents);
      
      console.log(`[MeiliSearchService] Updated ${documents.length} documents in index ${indexUid || this.defaultIndex}`);
      return { taskUid: task.taskUid };
    } catch (error) {
      console.error('[MeiliSearchService] Update documents error:', error);
      throw new Error(`Failed to update documents: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async deleteDocument(
    documentId: string,
    indexUid?: string
  ): Promise<{ taskUid: number }> {
    try {
      const index = this.client.index(indexUid || this.defaultIndex);
      const task = await index.deleteDocument(documentId);
      
      console.log(`[MeiliSearchService] Deleted document ${documentId} from index ${indexUid || this.defaultIndex}`);
      return { taskUid: task.taskUid };
    } catch (error) {
      console.error('[MeiliSearchService] Delete document error:', error);
      throw new Error(`Failed to delete document: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async deleteDocuments(
    documentIds: string[],
    indexUid?: string
  ): Promise<{ taskUid: number }> {
    try {
      const index = this.client.index(indexUid || this.defaultIndex);
      const task = await index.deleteDocuments(documentIds);
      
      console.log(`[MeiliSearchService] Deleted ${documentIds.length} documents from index ${indexUid || this.defaultIndex}`);
      return { taskUid: task.taskUid };
    } catch (error) {
      console.error('[MeiliSearchService] Delete documents error:', error);
      throw new Error(`Failed to delete documents: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async getAllIndexes(): Promise<string[]> {
    try {
      const indexes = await this.client.getIndexes();
      return indexes.results.map(index => index.uid);
    } catch (error) {
      console.error('[MeiliSearchService] Get indexes error:', error);
      throw new Error(`Failed to get indexes: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async createIndex(
    indexUid: string,
    options?: { primaryKey?: string }
  ): Promise<{ taskUid: number }> {
    try {
      const task = await this.client.createIndex(indexUid, options);
      
      console.log(`[MeiliSearchService] Created index ${indexUid}`);
      return { taskUid: task.taskUid };
    } catch (error) {
      console.error('[MeiliSearchService] Create index error:', error);
      throw new Error(`Failed to create index: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async deleteIndex(indexUid: string): Promise<{ taskUid: number }> {
    try {
      const task = await this.client.deleteIndex(indexUid);
      
      console.log(`[MeiliSearchService] Deleted index ${indexUid}`);
      return { taskUid: task.taskUid };
    } catch (error) {
      console.error('[MeiliSearchService] Delete index error:', error);
      throw new Error(`Failed to delete index: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async getStats(indexUid?: string): Promise<any> {
    try {
      if (indexUid) {
        const index = this.client.index(indexUid);
        return await index.getStats();
      } else {
        return await this.client.getStats();
      }
    } catch (error) {
      console.error('[MeiliSearchService] Get stats error:', error);
      throw new Error(`Failed to get stats: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async waitForTask(taskUid: number): Promise<any> {
    try {
      return await this.client.waitForTask(taskUid);
    } catch (error) {
      console.error('[MeiliSearchService] Wait for task error:', error);
      throw new Error(`Failed to wait for task: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async health(): Promise<{ status: string }> {
    try {
      const health = await this.client.health();
      return { status: health.status };
    } catch (error) {
      console.error('[MeiliSearchService] Health check error:', error);
      return { status: 'unhealthy' };
    }
  }
}

export const meiliSearchService = new MeiliSearchService();