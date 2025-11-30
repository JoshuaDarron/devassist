/**
 * Context Collectors - Base Types
 * Defines interfaces for all DevTools context collectors
 */

export interface CollectorMetadata {
  name: string;
  enabled: boolean;
  estimatedTokens: number;
  lastCollected?: Date;
}

export interface CollectorPreview {
  summary: string;
  itemCount: number;
  sizeBytes: number;
  snippet: string;
}

export interface BaseCollector<T = any> {
  /**
   * Unique identifier for this collector
   */
  readonly id: string;
  
  /**
   * Human-readable name
   */
  readonly name: string;
  
  /**
   * Collect data from DevTools
   */
  collect(): Promise<T>;
  
  /**
   * Generate preview of what will be sent
   */
  preview(data: T): CollectorPreview;
  
  /**
   * Serialize data for LLM consumption
   */
  serialize(data: T): string;
  
  /**
   * Estimate token count for collected data
   */
  estimateTokens(data: T): number;
}

/**
 * Console log entry
 */
export interface ConsoleEntry {
  timestamp: number;
  level: 'log' | 'info' | 'warn' | 'error' | 'debug';
  message: string;
  args: any[];
  stackTrace?: string;
  url?: string;
  lineNumber?: number;
}

/**
 * Network request entry (simplified HAR)
 */
export interface NetworkEntry {
  id: string;
  url: string;
  method: string;
  status: number;
  statusText: string;
  requestHeaders: { [key: string]: string };
  responseHeaders: { [key: string]: string };
  requestBody?: string;
  responseBody?: string;
  timing: {
    startTime: number;
    duration: number;
  };
  fromCache: boolean;
  error?: string;
}

/**
 * Element information
 */
export interface ElementInfo {
  selector: string;
  outerHTML: string;
  computedStyle: { [key: string]: string };
  boundingBox: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  cssRules: Array<{
    selector: string;
    properties: { [key: string]: string };
    sourceFile: string;
    sourceLine: number;
  }>;
}

/**
 * Source file information
 */
export interface SourceInfo {
  url: string;
  content: string;
  lineCount: number;
  activeLine?: number;
  breakpoints: number[];
  callStack?: Array<{
    functionName: string;
    url: string;
    lineNumber: number;
    columnNumber: number;
  }>;
}

/**
 * Performance metrics
 */
export interface PerformanceMetrics {
  navigationTiming: {
    domContentLoaded: number;
    loadComplete: number;
    firstPaint?: number;
    firstContentfulPaint?: number;
  };
  longTasks: Array<{
    startTime: number;
    duration: number;
    attribution?: string;
  }>;
  memoryUsage?: {
    usedJSHeapSize: number;
    totalJSHeapSize: number;
    jsHeapSizeLimit: number;
  };
  layoutShifts: Array<{
    score: number;
    timestamp: number;
  }>;
}

/**
 * Application storage data
 */
export interface ApplicationStorage {
  localStorage: { [key: string]: string };
  sessionStorage: { [key: string]: string };
  cookies: Array<{
    name: string;
    value: string;
    domain: string;
    path: string;
    secure: boolean;
    httpOnly: boolean;
  }>;
  indexedDB?: Array<{
    database: string;
    stores: string[];
  }>;
}

/**
 * Sanitization utilities
 */
export class DataSanitizer {
  private static readonly SENSITIVE_PATTERNS = [
    /api[_-]?key/i,
    /secret/i,
    /password/i,
    /token/i,
    /auth/i,
    /bearer/i,
    /session/i,
    /cookie/i,
    /credential/i
  ];
  
  private static readonly REDACTED = '[REDACTED]';
  
  static sanitizeObject(obj: any, depth = 0): any {
    if (depth > 5) return '[MAX_DEPTH]';
    
    if (obj === null || obj === undefined) return obj;
    
    if (typeof obj === 'string') {
      return this.sanitizeString(obj);
    }
    
    if (Array.isArray(obj)) {
      return obj.map(item => this.sanitizeObject(item, depth + 1));
    }
    
    if (typeof obj === 'object') {
      const sanitized: any = {};
      for (const [key, value] of Object.entries(obj)) {
        if (this.isSensitiveKey(key)) {
          sanitized[key] = this.REDACTED;
        } else {
          sanitized[key] = this.sanitizeObject(value, depth + 1);
        }
      }
      return sanitized;
    }
    
    return obj;
  }
  
  static sanitizeString(str: string): string {
    // Redact potential JWT tokens
    str = str.replace(/eyJ[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+/g, this.REDACTED);
    
    // Redact API keys (common formats)
    str = str.replace(/[A-Za-z0-9]{32,}/g, (match) => {
      // Keep short alphanumeric strings, redact long ones that look like keys
      return match.length > 40 ? this.REDACTED : match;
    });
    
    return str;
  }
  
  static isSensitiveKey(key: string): boolean {
    return this.SENSITIVE_PATTERNS.some(pattern => pattern.test(key));
  }
  
  static sanitizeHeaders(headers: { [key: string]: string }): { [key: string]: string } {
    const sanitized: { [key: string]: string } = {};
    
    for (const [key, value] of Object.entries(headers)) {
      const lowerKey = key.toLowerCase();
      if (lowerKey.includes('authorization') || 
          lowerKey.includes('cookie') || 
          lowerKey.includes('token')) {
        sanitized[key] = this.REDACTED;
      } else {
        sanitized[key] = value;
      }
    }
    
    return sanitized;
  }
}
