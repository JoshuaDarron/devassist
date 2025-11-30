/**
 * Network Collector
 * Collects network requests and responses from DevTools Network panel
 */

import { BaseCollector, NetworkEntry, CollectorPreview, DataSanitizer } from './types';
import { estimateTokenCount } from '../adapters/ai';

export interface NetworkCollectorConfig {
  maxEntries: number;
  includeRequestBodies: boolean;
  includeResponseBodies: boolean;
  maxBodySize: number; // bytes
  includeImages: boolean;
  includeFonts: boolean;
}

export class NetworkCollector implements BaseCollector<NetworkEntry[]> {
  readonly id = 'network';
  readonly name = 'Network';
  
  private config: NetworkCollectorConfig;
  private entries: NetworkEntry[] = [];
  
  constructor(config: Partial<NetworkCollectorConfig> = {}) {
    this.config = {
      maxEntries: config.maxEntries ?? 50,
      includeRequestBodies: config.includeRequestBodies ?? true,
      includeResponseBodies: config.includeResponseBodies ?? true,
      maxBodySize: config.maxBodySize ?? 10240, // 10KB default
      includeImages: config.includeImages ?? false,
      includeFonts: config.includeFonts ?? false
    };
  }
  
  async collect(): Promise<NetworkEntry[]> {
    const requests = await this.getNetworkRequests();
    
    // Filter based on config
    let filtered = requests.filter(req => {
      const contentType = req.responseHeaders['content-type'] || '';
      
      if (!this.config.includeImages && contentType.includes('image/')) {
        return false;
      }
      
      if (!this.config.includeFonts && contentType.includes('font/')) {
        return false;
      }
      
      return true;
    });
    
    // Limit to max entries (prioritize failed requests and recent)
    if (filtered.length > this.config.maxEntries) {
      const failed = filtered.filter(r => r.status >= 400);
      const successful = filtered.filter(r => r.status < 400);
      
      const failedToKeep = Math.min(failed.length, Math.floor(this.config.maxEntries * 0.7));
      const successfulToKeep = this.config.maxEntries - failedToKeep;
      
      filtered = [
        ...failed.slice(-failedToKeep),
        ...successful.slice(-successfulToKeep)
      ];
    }
    
    // Sanitize sensitive data
    filtered = filtered.map(req => ({
      ...req,
      requestHeaders: DataSanitizer.sanitizeHeaders(req.requestHeaders),
      responseHeaders: DataSanitizer.sanitizeHeaders(req.responseHeaders),
      requestBody: req.requestBody ? this.sanitizeBody(req.requestBody) : undefined,
      responseBody: req.responseBody ? this.sanitizeBody(req.responseBody) : undefined
    }));
    
    this.entries = filtered;
    return filtered;
  }
  
  private sanitizeBody(body: string): string {
    // Truncate if too large
    if (body.length > this.config.maxBodySize) {
      body = body.substring(0, this.config.maxBodySize) + '\n... [truncated]';
    }
    
    // Try to parse as JSON and sanitize
    try {
      const parsed = JSON.parse(body);
      const sanitized = DataSanitizer.sanitizeObject(parsed);
      return JSON.stringify(sanitized, null, 2);
    } catch {
      // Not JSON, just sanitize as string
      return DataSanitizer.sanitizeString(body);
    }
  }
  
  private async getNetworkRequests(): Promise<NetworkEntry[]> {
    return new Promise((resolve) => {
      const code = `
        (function() {
          if (window.__devassist_network_log) {
            return window.__devassist_network_log;
          }
          return [];
        })()
      `;
      
      chrome.devtools.inspectedWindow.eval(code, (result, error) => {
        if (error) {
          console.error('Failed to collect network requests:', error);
          resolve([]);
        } else {
          resolve(result as NetworkEntry[] || []);
        }
      });
    });
  }
  
  preview(data: NetworkEntry[]): CollectorPreview {
    const failedCount = data.filter(e => e.status >= 400).length;
    const totalSize = data.reduce((sum, e) => {
      const reqSize = e.requestBody?.length || 0;
      const resSize = e.responseBody?.length || 0;
      return sum + reqSize + resSize;
    }, 0);
    
    const summary = `${data.length} requests (${failedCount} failed, ${(totalSize / 1024).toFixed(2)} KB)`;
    
    const snippet = data.slice(0, 3)
      .map(e => `[${e.status}] ${e.method} ${e.url}`)
      .join('\n');
    
    const sizeBytes = new Blob([this.serialize(data)]).size;
    
    return {
      summary,
      itemCount: data.length,
      sizeBytes,
      snippet
    };
  }
  
  serialize(data: NetworkEntry[]): string {
    const output: string[] = [];
    
    output.push('=== NETWORK REQUESTS ===\n');
    
    for (const entry of data) {
      output.push(`Request ID: ${entry.id}`);
      output.push(`${entry.method} ${entry.url}`);
      output.push(`Status: ${entry.status} ${entry.statusText}`);
      output.push(`Timing: ${entry.timing.duration.toFixed(2)}ms`);
      output.push(`From Cache: ${entry.fromCache}`);
      
      if (entry.error) {
        output.push(`ERROR: ${entry.error}`);
      }
      
      output.push('\nRequest Headers:');
      for (const [key, value] of Object.entries(entry.requestHeaders)) {
        output.push(`  ${key}: ${value}`);
      }
      
      if (entry.requestBody && this.config.includeRequestBodies) {
        output.push('\nRequest Body:');
        output.push(entry.requestBody);
      }
      
      output.push('\nResponse Headers:');
      for (const [key, value] of Object.entries(entry.responseHeaders)) {
        output.push(`  ${key}: ${value}`);
      }
      
      if (entry.responseBody && this.config.includeResponseBodies) {
        output.push('\nResponse Body:');
        output.push(entry.responseBody);
      }
      
      output.push('\n' + '='.repeat(80) + '\n');
    }
    
    return output.join('\n');
  }
  
  estimateTokens(data: NetworkEntry[]): number {
    return estimateTokenCount(this.serialize(data));
  }
  
  /**
   * Get failed requests only
   */
  getFailedRequests(): NetworkEntry[] {
    return this.entries.filter(e => e.status >= 400);
  }
  
  /**
   * Get slow requests (> threshold ms)
   */
  getSlowRequests(thresholdMs: number = 1000): NetworkEntry[] {
    return this.entries.filter(e => e.timing.duration > thresholdMs);
  }
  
  /**
   * Get requests by URL pattern
   */
  filterByUrl(pattern: string | RegExp): NetworkEntry[] {
    const regex = typeof pattern === 'string' ? new RegExp(pattern, 'i') : pattern;
    return this.entries.filter(e => regex.test(e.url));
  }
  
  /**
   * Generate HAR format for replay
   */
  toHAR(entries?: NetworkEntry[]): any {
    const data = entries || this.entries;
    
    return {
      log: {
        version: '1.2',
        creator: {
          name: 'DevAssist',
          version: '1.0.0'
        },
        entries: data.map(entry => ({
          startedDateTime: new Date(entry.timing.startTime).toISOString(),
          time: entry.timing.duration,
          request: {
            method: entry.method,
            url: entry.url,
            httpVersion: 'HTTP/1.1',
            headers: Object.entries(entry.requestHeaders).map(([name, value]) => ({ name, value })),
            queryString: [],
            postData: entry.requestBody ? {
              mimeType: entry.requestHeaders['content-type'] || 'text/plain',
              text: entry.requestBody
            } : undefined
          },
          response: {
            status: entry.status,
            statusText: entry.statusText,
            httpVersion: 'HTTP/1.1',
            headers: Object.entries(entry.responseHeaders).map(([name, value]) => ({ name, value })),
            content: entry.responseBody ? {
              size: entry.responseBody.length,
              mimeType: entry.responseHeaders['content-type'] || 'text/plain',
              text: entry.responseBody
            } : { size: 0, mimeType: 'text/plain' }
          },
          cache: {},
          timings: {
            send: 0,
            wait: entry.timing.duration,
            receive: 0
          }
        }))
      }
    };
  }
}

/**
 * Network request listener script to inject into page
 */
export const NETWORK_LISTENER_SCRIPT = `
(function() {
  if (window.__devassist_network_log) return;
  
  window.__devassist_network_log = [];
  const maxRequests = 100;
  
  // Intercept fetch
  const originalFetch = window.fetch;
  window.fetch = function(...args) {
    const startTime = performance.now();
    const url = args[0] instanceof Request ? args[0].url : args[0];
    const init = args[1] || {};
    
    const requestId = Math.random().toString(36).substring(7);
    
    return originalFetch.apply(this, args).then(async response => {
      const duration = performance.now() - startTime;
      
      const entry = {
        id: requestId,
        url: url,
        method: init.method || 'GET',
        status: response.status,
        statusText: response.statusText,
        requestHeaders: init.headers || {},
        responseHeaders: Object.fromEntries(response.headers.entries()),
        timing: {
          startTime: startTime,
          duration: duration
        },
        fromCache: response.headers.get('cf-cache-status') === 'HIT'
      };
      
      window.__devassist_network_log.push(entry);
      
      if (window.__devassist_network_log.length > maxRequests) {
        window.__devassist_network_log.shift();
      }
      
      return response;
    }).catch(error => {
      const duration = performance.now() - startTime;
      
      window.__devassist_network_log.push({
        id: requestId,
        url: url,
        method: init.method || 'GET',
        status: 0,
        statusText: 'Network Error',
        requestHeaders: init.headers || {},
        responseHeaders: {},
        timing: {
          startTime: startTime,
          duration: duration
        },
        fromCache: false,
        error: error.message
      });
      
      throw error;
    });
  };
  
  // Intercept XMLHttpRequest
  const originalXHROpen = XMLHttpRequest.prototype.open;
  const originalXHRSend = XMLHttpRequest.prototype.send;
  
  XMLHttpRequest.prototype.open = function(method, url, ...args) {
    this.__devassist_url = url;
    this.__devassist_method = method;
    this.__devassist_startTime = performance.now();
    return originalXHROpen.apply(this, [method, url, ...args]);
  };
  
  XMLHttpRequest.prototype.send = function(...args) {
    const xhr = this;
    
    xhr.addEventListener('load', function() {
      const duration = performance.now() - xhr.__devassist_startTime;
      
      window.__devassist_network_log.push({
        id: Math.random().toString(36).substring(7),
        url: xhr.__devassist_url,
        method: xhr.__devassist_method,
        status: xhr.status,
        statusText: xhr.statusText,
        requestHeaders: {},
        responseHeaders: xhr.getAllResponseHeaders().split('\\n').reduce((acc, line) => {
          const [key, value] = line.split(': ');
          if (key) acc[key] = value;
          return acc;
        }, {}),
        timing: {
          startTime: xhr.__devassist_startTime,
          duration: duration
        },
        fromCache: false
      });
      
      if (window.__devassist_network_log.length > maxRequests) {
        window.__devassist_network_log.shift();
      }
    });
    
    return originalXHRSend.apply(this, args);
  };
})();
`;
