// src/agents/tools/webOperations.ts
import { ToolResult, ToolContext } from '../types/agentTypes';

// Define web operation types locally
export interface SearchWebParams {
  query: string;
  limit?: number;
}

export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
}

export interface FetchUrlParams {
  url: string;
  method?: 'GET' | 'POST';
  headers?: Record<string, string>;
  timeout?: number;
}

export interface HttpResponse {
  status: number;
  headers: Record<string, string>;
  body: string;
}

export interface DownloadFileParams {
  url: string;
  filename?: string;
  destination?: string;
  maxSize?: number;
  timeout?: number;
  overwrite?: boolean;
}

export interface DownloadResult {
  success: boolean;
  filename: string;
  size: number;
  path: string;
  filePath: string;
  fileSize: number;
  downloadTime: number;
}

export interface ParseHtmlParams {
  html: string;
  selector?: string;
}

export interface ParsedHtmlResult {
  text: string;
  links: Array<{ href: string; text: string }>;
  images: Array<{ src: string; alt?: string }>;
}
import { SecuritySandbox } from '../security/SecuritySandbox';
import https from 'https';
import http from 'http';
import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { URL } from 'url';

export class WebOperations {
  public name: string;
  private securitySandbox: typeof SecuritySandbox;

  constructor(securitySandbox: typeof SecuritySandbox = SecuritySandbox) {
    this.name = 'web_operations';
    this.securitySandbox = securitySandbox;
  }

  // Security and rate limiting constants
  private static readonly USER_AGENTS = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  ];

  private static readonly BLOCKED_CONTENT_TYPES = [
    'application/x-executable',
    'application/x-msdownload',
    'application/x-msdos-program',
    'application/x-winexe',
    'application/octet-stream',
    'application/x-shockwave-flash'
  ];

  private static readonly SAFE_CONTENT_TYPES = [
    'text/html',
    'text/plain',
    'application/json',
    'application/xml',
    'text/xml',
    'application/rss+xml',
    'application/atom+xml',
    'text/css',
    'application/javascript',
    'text/javascript'
  ];

  // Request limits and timeouts
  private static readonly MAX_REDIRECTS = 5;
  private static readonly DEFAULT_TIMEOUT = 300000; // 5 minutes
  private static readonly MAX_RESPONSE_SIZE = 2 * 1024 * 1024 * 1024; // 2GB
  private static readonly MAX_CONCURRENT_REQUESTS = 5;

  // Rate limiting storage
  private static requestCount = new Map<string, { count: number; resetTime: number }>();
  private static activeRequests = new Set<string>();

  /**
   * Execute operation with timeout protection
   */
  private static async executeWithTimeout<T>(
    operation: Promise<T>,
    context: ToolContext
  ): Promise<T> {
    let timeoutId: NodeJS.Timeout;
    const timeoutPromise = new Promise<T>((_, reject) => {
      timeoutId = setTimeout(() => {
        reject(new Error('Operation timed out'));
      }, context.maxExecutionTime || 30000);
    });
    return Promise.race([
      operation.finally(() => clearTimeout(timeoutId)),
      timeoutPromise
    ]);
  }

  /**
   * Get random user agent for requests
   */
  private static getRandomUserAgent(): string {
    // Безопасно возвращаем первый, если массив пуст
    return this.USER_AGENTS[Math.floor(Math.random() * this.USER_AGENTS.length)] || this.USER_AGENTS[0] || 'Mozilla/5.0';
  }

  /**
   * Validate and sanitize URL
   */
  private static validateAndSanitizeUrl(url: string, context: ToolContext): string {
    try {
      // Basic URL validation
      const parsedUrl = new URL(url);

      // Security validation through sandbox
      if (!SecuritySandbox.validateUrl(url)) {
        throw new Error('URL blocked by security policy');
      }

      // Protocol validation
      if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
        throw new Error(`Unsupported protocol: ${parsedUrl.protocol}`);
      }

      // Return normalized URL
      return parsedUrl.toString();
    } catch (error) {
      throw new Error(`Invalid URL: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Check content type safety
   */
  private static isContentTypeSafe(contentType: string): boolean {
    const lowerContentType = contentType.toLowerCase();

    // Check if explicitly blocked
    for (const blocked of this.BLOCKED_CONTENT_TYPES) {
      if (lowerContentType.includes(blocked)) {
        return false;
      }
    }

    // Check if explicitly safe
    for (const safe of this.SAFE_CONTENT_TYPES) {
      if (lowerContentType.includes(safe)) {
        return true;
      }
    }

    // Default to safe for unknown text types
    return lowerContentType.startsWith('text/') || 
           lowerContentType.includes('json') || 
           lowerContentType.includes('xml');
  }

  /**
   * Core HTTP request method with comprehensive security
   */
  private static async makeHttpRequest(
    url: string,
    options: {
      method?: string;
      headers?: Record<string, string>;
      body?: string | Buffer;
      timeout?: number;
      followRedirects?: boolean;
      maxRedirects?: number;
      maxSize?: number;
      validateContentType?: boolean;
    } = {}
  ): Promise<{
    status: number;
    statusText: string;
    headers: Record<string, string>;
    body: string | Buffer;
    redirected: boolean;
    finalUrl: string;
    responseTime: number;
  }> {
    const requestStartTime = Date.now();

    return new Promise((resolve, reject) => {
      const parsedUrl = new URL(url);
      const isHttps = parsedUrl.protocol === 'https:';
      const httpModule = isHttps ? https : http;

      const requestOptions = {
        hostname: parsedUrl.hostname,
        port: parsedUrl.port || (isHttps ? 443 : 80),
        path: parsedUrl.pathname + parsedUrl.search,
        method: options.method || 'GET',
        headers: {
          'User-Agent': this.getRandomUserAgent(),
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
          'Accept-Encoding': 'gzip, deflate, br',
          'Cache-Control': 'no-cache',
          'DNT': '1',
          'Connection': 'close',
          'Sec-Fetch-Dest': 'document',
          'Sec-Fetch-Mode': 'navigate',
          'Sec-Fetch-Site': 'none',
          'Upgrade-Insecure-Requests': '1',
          ...options.headers
        },
        timeout: options.timeout || this.DEFAULT_TIMEOUT,
        // Security options
        rejectUnauthorized: true,
        checkServerIdentity: (hostname: string, cert: any) => {
          // Additional certificate validation could be added here
          return undefined;
        }
      };

      let redirectCount = 0;
      let finalUrl = url;
      let redirected = false;

      const makeRequest = (requestUrl: string): void => {
        const currentUrl = new URL(requestUrl);
        const currentOptions = {
          ...requestOptions,
          hostname: currentUrl.hostname,
          port: currentUrl.port || (currentUrl.protocol === 'https:' ? 443 : 80),
          path: currentUrl.pathname + currentUrl.search
        };

        const req = httpModule.request(currentOptions, (res) => {
          // Handle redirects
          if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
            if (!options.followRedirects) {
              resolve({
                status: res.statusCode,
                statusText: res.statusMessage || '',
                headers: res.headers as Record<string, string>,
                body: '',
                redirected: false,
                finalUrl: requestUrl,
                responseTime: Date.now() - requestStartTime
              });
              return;
            }

            if (redirectCount >= (options.maxRedirects || this.MAX_REDIRECTS)) {
              reject(new Error(`Too many redirects (${redirectCount})`));
              return;
            }

            redirectCount++;
            redirected = true;

            try {
              const redirectUrl = new URL(res.headers.location, requestUrl).toString();
              finalUrl = redirectUrl;

              // Validate redirect URL
              const redirectParsed = new URL(redirectUrl);
              if (!['http:', 'https:'].includes(redirectParsed.protocol)) {
                reject(new Error(`Invalid redirect protocol: ${redirectParsed.protocol}`));
                return;
              }

              makeRequest(redirectUrl);
              return;
            } catch (error) {
              reject(new Error(`Invalid redirect URL: ${res.headers.location}`));
              return;
            }
          }

          // Validate content type if requested
          const contentType = res.headers['content-type'] || '';
          if (options.validateContentType !== false && !this.isContentTypeSafe(contentType)) {
            reject(new Error(`Unsafe content type: ${contentType}`));
            return;
          }

          // Check content length
          const contentLength = parseInt(res.headers['content-length'] || '0');
          const maxSize = options.maxSize || this.MAX_RESPONSE_SIZE;
          if (contentLength > 0 && contentLength > maxSize) {
            reject(new Error(`Response too large: ${contentLength} bytes (max: ${maxSize})`));
            return;
          }

          // Handle response data
          const chunks: Buffer[] = [];
          let receivedBytes = 0;

          res.on('data', (chunk: Buffer) => {
            receivedBytes += chunk.length;
            if (receivedBytes > maxSize) {
              req.destroy();
              reject(new Error(`Response too large: ${receivedBytes} bytes (max: ${maxSize})`));
              return;
            }
            chunks.push(chunk);
          });

          res.on('end', () => {
            try {
              const buffer = Buffer.concat(chunks);
              let body: string | Buffer;

              // Handle different content types
              if (contentType.includes('application/json') || 
                  contentType.includes('text/') || 
                  contentType.includes('application/xml')) {
                body = buffer.toString('utf8');
              } else {
                body = buffer;
              }

              resolve({
                status: res.statusCode || 0,
                statusText: res.statusMessage || '',
                headers: res.headers as Record<string, string>,
                body,
                redirected,
                finalUrl,
                responseTime: Date.now() - requestStartTime
              });
            } catch (error) {
              reject(new Error(`Response processing error: ${error instanceof Error ? error.message : String(error)}`));
            }
          });

          res.on('error', (error) => {
            reject(new Error(`Response error: ${error.message}`));
          });
        });

        req.on('error', (error) => {
          reject(new Error(`Request error: ${error.message}`));
        });

        req.on('timeout', () => {
          req.destroy();
          reject(new Error('Request timeout'));
        });

        // Write request body if provided
        if (options.body) {
          if (Buffer.isBuffer(options.body)) {
            req.write(options.body);
          } else {
            req.write(options.body, 'utf8');
          }
        }

        req.end();
      };

      makeRequest(url);
    });
  }

  /**
   * Check rate limits for user
   */
  private static checkWebRateLimit(userId: string, operation: string): boolean {
    const key = `${userId}:${operation}`;
    const now = Date.now();
    const windowMs = 60000; // 1 minute window
    const maxRequests = 30; // 30 requests per minute

    const current = this.requestCount.get(key);

    if (!current || now > current.resetTime) {
      this.requestCount.set(key, {
        count: 1,
        resetTime: now + windowMs
      });
      return true;
    }

    if (current.count >= maxRequests) {
      return false;
    }

    current.count++;
    return true;
  }

  /**
   * Track concurrent requests
   */
  private static async trackConcurrentRequest<T>(
    userId: string,
    operation: () => Promise<T>
  ): Promise<T> {
    const requestId = `${userId}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    if (this.activeRequests.size >= this.MAX_CONCURRENT_REQUESTS) {
      throw new Error('Too many concurrent requests');
    }

    this.activeRequests.add(requestId);

    try {
      return await operation();
    } finally {
      this.activeRequests.delete(requestId);
    }
  }

  /**
   * Generate request fingerprint for caching/tracking
   */
  private static generateRequestFingerprint(url: string, options: any): string {
    const data = JSON.stringify({ url, ...options });
    return crypto.createHash('sha256').update(data).digest('hex').substring(0, 16);
  }

  /**
   * Log web operation for audit trail
   */
  private static logWebOperation(
    operation: string,
    url: string,
    context: ToolContext,
    success: boolean,
    details?: any
  ): void {
    console.log(`[WEB_${operation.toUpperCase()}] ${success ? 'SUCCESS' : 'FAILED'}: ${url}`, {
      userId: context.userId,
      sessionId: context.sessionId,
      agentId: context.agentId,
      timestamp: new Date().toISOString(),
      success,
      ...details
    });
  }

  /**
   * Безопасная загрузка файлов с URL
   */
  public static async downloadFile(params: DownloadFileParams, context: ToolContext): Promise<ToolResult> {
    const startTime = Date.now();
    
    try {
      // Проверяем rate limits
      if (!this.checkWebRateLimit(context.userId, 'download')) {
        throw new Error('Rate limit exceeded for downloads');
      }

      // Валидируем URL
      const validatedUrl = this.validateAndSanitizeUrl(params.url, context);
      
      // Создаем папку downloads в корне проекта ai-chat (на уровень выше от backend)
      const downloadDir = '/home/ki/ai-chat-clean/Downloads';
      await fs.mkdir(downloadDir, { recursive: true });

      // Генерируем нормальное имя файла
      const urlPath = new URL(validatedUrl).pathname;
      const originalFilename = path.basename(urlPath) || 'download';
      const extension = path.extname(originalFilename) || '';
      const baseName = path.basename(originalFilename, extension);
      
      // Используем оригинальное имя файла если есть, иначе создаем простое
      const finalFilename = params.destination ? 
        path.basename(params.destination) : 
        (originalFilename && originalFilename !== 'download' ? originalFilename : `download${extension || '.bin'}`);
      
      const filePath = path.join(downloadDir, finalFilename);

      // Проверяем что файл не существует или можно перезаписать
      if (!params.overwrite) {
        try {
          await fs.access(filePath);
          throw new Error(`File already exists: ${finalFilename}`);
        } catch (error) {
          // Файл не существует - это хорошо
        }
      }

      // Выполняем загрузку с лимитами
      const response = await this.trackConcurrentRequest(context.userId, async () => {
        return await this.makeHttpRequest(validatedUrl, {
          method: 'GET',
          timeout: params.timeout || 300000, // 5 минут по умолчанию
          maxSize: params.maxSize || 2 * 1024 * 1024 * 1024, // 2GB max по умолчанию
          followRedirects: true,
          validateContentType: false // Разрешаем любые типы файлов для загрузки
        });
      });

      if (response.status !== 200) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      // Сохраняем файл
      const fileBuffer = Buffer.isBuffer(response.body) ? response.body : Buffer.from(response.body as string);
      await fs.writeFile(filePath, fileBuffer);

      // Вычисляем checksum
      const checksum = crypto.createHash('sha256').update(fileBuffer).digest('hex');

      const result: DownloadResult = {
        success: true,
        filename: finalFilename,
        size: fileBuffer.length,
        path: filePath,
        filePath: filePath,
        fileSize: fileBuffer.length,
        downloadTime: Date.now() - startTime
      };

      this.logWebOperation('download', validatedUrl, context, true, {
        fileSize: result.size,
        downloadTime: Date.now() - startTime,
        filePath: result.path
      });

      // Создаем красивый ответ пользователю
      const fileLink = `file://${filePath}`;
      const fileSizeMB = (fileBuffer.length / (1024 * 1024)).toFixed(2);
      const downloadMessage = `✅ Скачал файл **${finalFilename}** (${fileSizeMB} MB)\n\n📁 Сохранен в: \`${filePath}\`\n\n🔗 [Открыть файл](${fileLink})`;

      return {
        success: true,
        data: result,
        // message: downloadMessage, // Remove as not part of ToolResult interface
        timestamp: new Date().toISOString(),
        executionTime: Date.now() - startTime
      };

    } catch (error) {
      this.logWebOperation('download', params.url, context, false, {
        error: error instanceof Error ? error.message : String(error)
      });

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Download failed',
        timestamp: new Date().toISOString(),
        executionTime: Date.now() - startTime
      };
    }
  }

  // Заглушка для поиска в интернете
  async search_web(params: SearchWebParams, context: ToolContext) {
    // Временная заглушка - возвращаем пустой результат
    return {
      success: false,
      error: 'Web search is not implemented yet',
      results: []
    };
  }
}

// Export the class for use in other modules
export default WebOperations;
