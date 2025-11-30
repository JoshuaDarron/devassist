/**
 * Console Collector
 * Collects console logs, errors, and warnings from DevTools Console
 */

import { BaseCollector, ConsoleEntry, CollectorPreview, DataSanitizer } from './types';
import { estimateTokenCount } from '../adapters/ai';

export interface ConsoleCollectorConfig {
  maxEntries: number;
  includeDebug: boolean;
  includeStackTraces: boolean;
  expandObjects: boolean;
  objectDepth: number;
}

export class ConsoleCollector implements BaseCollector<ConsoleEntry[]> {
  readonly id = 'console';
  readonly name = 'Console';
  
  private config: ConsoleCollectorConfig;
  private entries: ConsoleEntry[] = [];
  
  constructor(config: Partial<ConsoleCollectorConfig> = {}) {
    this.config = {
      maxEntries: config.maxEntries ?? 100,
      includeDebug: config.includeDebug ?? false,
      includeStackTraces: config.includeStackTraces ?? true,
      expandObjects: config.expandObjects ?? true,
      objectDepth: config.objectDepth ?? 2
    };
    
    this.setupListener();
  }
  
  private setupListener(): void {
    // In a real implementation, this would use chrome.devtools.inspectedWindow.eval
    // to inject a console listener into the page
    // For now, we'll simulate collection
  }
  
  async collect(): Promise<ConsoleEntry[]> {
    // Use DevTools Runtime API to get console messages
    const logs = await this.getConsoleLogs();
    
    // Filter based on config
    let filtered = logs;
    if (!this.config.includeDebug) {
      filtered = filtered.filter(log => log.level !== 'debug');
    }
    
    // Limit to max entries (keep most recent)
    if (filtered.length > this.config.maxEntries) {
      filtered = filtered.slice(-this.config.maxEntries);
    }
    
    // Sanitize data
    filtered = filtered.map(log => ({
      ...log,
      args: DataSanitizer.sanitizeObject(log.args, 0),
      message: DataSanitizer.sanitizeString(log.message)
    }));
    
    this.entries = filtered;
    return filtered;
  }
  
  private async getConsoleLogs(): Promise<ConsoleEntry[]> {
    return new Promise((resolve) => {
      // Evaluate in the inspected window to get console logs
      const code = `
        (function() {
          // Access stored console logs if available
          if (window.__devassist_console_logs) {
            return window.__devassist_console_logs;
          }
          return [];
        })()
      `;
      
      chrome.devtools.inspectedWindow.eval(code, (result, error) => {
        if (error) {
          console.error('Failed to collect console logs:', error);
          resolve([]);
        } else {
          resolve(result as ConsoleEntry[] || []);
        }
      });
    });
  }
  
  preview(data: ConsoleEntry[]): CollectorPreview {
    const errorCount = data.filter(e => e.level === 'error').length;
    const warnCount = data.filter(e => e.level === 'warn').length;
    
    const summary = `${data.length} entries (${errorCount} errors, ${warnCount} warnings)`;
    
    // Create snippet from first few entries
    const snippet = data.slice(0, 3)
      .map(e => `[${e.level.toUpperCase()}] ${e.message.substring(0, 100)}`)
      .join('\n');
    
    const sizeBytes = new Blob([this.serialize(data)]).size;
    
    return {
      summary,
      itemCount: data.length,
      sizeBytes,
      snippet
    };
  }
  
  serialize(data: ConsoleEntry[]): string {
    const output: string[] = [];
    
    output.push('=== CONSOLE LOGS ===\n');
    
    for (const entry of data) {
      const timestamp = new Date(entry.timestamp).toISOString();
      output.push(`[${timestamp}] [${entry.level.toUpperCase()}] ${entry.message}`);
      
      if (entry.args && entry.args.length > 0) {
        output.push('  Args: ' + JSON.stringify(entry.args, null, 2));
      }
      
      if (this.config.includeStackTraces && entry.stackTrace) {
        output.push('  Stack trace:');
        output.push(entry.stackTrace.split('\n').map(line => '    ' + line).join('\n'));
      }
      
      if (entry.url) {
        output.push(`  Source: ${entry.url}:${entry.lineNumber || '?'}`);
      }
      
      output.push('');
    }
    
    return output.join('\n');
  }
  
  estimateTokens(data: ConsoleEntry[]): number {
    return estimateTokenCount(this.serialize(data));
  }
  
  /**
   * Get entries filtered by criteria
   */
  getErrorsOnly(): ConsoleEntry[] {
    return this.entries.filter(e => e.level === 'error');
  }
  
  /**
   * Get entries with stack traces
   */
  getEntriesWithStackTraces(): ConsoleEntry[] {
    return this.entries.filter(e => e.stackTrace);
  }
  
  /**
   * Search entries by text
   */
  searchEntries(query: string): ConsoleEntry[] {
    const lowerQuery = query.toLowerCase();
    return this.entries.filter(e => 
      e.message.toLowerCase().includes(lowerQuery) ||
      (e.stackTrace && e.stackTrace.toLowerCase().includes(lowerQuery))
    );
  }
}

/**
 * Install console listener in the inspected page
 * This code will be injected into the page
 */
export const CONSOLE_LISTENER_SCRIPT = `
(function() {
  if (window.__devassist_console_logs) return;
  
  window.__devassist_console_logs = [];
  const maxLogs = 200;
  
  const originalConsole = {
    log: console.log,
    info: console.info,
    warn: console.warn,
    error: console.error,
    debug: console.debug
  };
  
  function captureLog(level, args) {
    const entry = {
      timestamp: Date.now(),
      level: level,
      message: args.map(arg => {
        if (typeof arg === 'object') {
          try {
            return JSON.stringify(arg, null, 2);
          } catch (e) {
            return String(arg);
          }
        }
        return String(arg);
      }).join(' '),
      args: args,
      stackTrace: level === 'error' ? new Error().stack : undefined,
      url: window.location.href
    };
    
    window.__devassist_console_logs.push(entry);
    
    // Keep only most recent logs
    if (window.__devassist_console_logs.length > maxLogs) {
      window.__devassist_console_logs.shift();
    }
  }
  
  ['log', 'info', 'warn', 'error', 'debug'].forEach(level => {
    console[level] = function(...args) {
      captureLog(level, args);
      originalConsole[level].apply(console, args);
    };
  });
  
  // Capture unhandled errors
  window.addEventListener('error', (event) => {
    captureLog('error', [event.message, event.error]);
  });
  
  // Capture unhandled promise rejections
  window.addEventListener('unhandledrejection', (event) => {
    captureLog('error', ['Unhandled Promise Rejection:', event.reason]);
  });
})();
`;
