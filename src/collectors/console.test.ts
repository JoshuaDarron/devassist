/**
 * Console Collector Tests
 */

import { ConsoleCollector } from '../collectors/console';
import type { ConsoleEntry } from '../collectors/types';

describe('ConsoleCollector', () => {
  let collector: ConsoleCollector;
  
  beforeEach(() => {
    collector = new ConsoleCollector({
      maxEntries: 10,
      includeDebug: false,
      includeStackTraces: true
    });
  });
  
  describe('Collection', () => {
    it('should collect console entries', async () => {
      const mockEntries: ConsoleEntry[] = [
        {
          timestamp: Date.now(),
          level: 'error',
          message: 'Test error',
          args: ['Test error'],
          stackTrace: 'Error: Test error\n    at test.js:1:1'
        },
        {
          timestamp: Date.now(),
          level: 'log',
          message: 'Test log',
          args: ['Test log']
        }
      ];
      
      // Mock eval to return our test data
      (chrome.devtools.inspectedWindow.eval as jest.Mock).mockImplementation(
        (code, callback) => callback(mockEntries, null)
      );
      
      const entries = await collector.collect();
      
      expect(entries).toHaveLength(2);
      expect(entries[0].level).toBe('error');
    });
    
    it('should filter out debug logs when configured', async () => {
      const mockEntries: ConsoleEntry[] = [
        { timestamp: Date.now(), level: 'error', message: 'Error', args: [] },
        { timestamp: Date.now(), level: 'debug', message: 'Debug', args: [] },
        { timestamp: Date.now(), level: 'log', message: 'Log', args: [] }
      ];
      
      (chrome.devtools.inspectedWindow.eval as jest.Mock).mockImplementation(
        (code, callback) => callback(mockEntries, null)
      );
      
      const entries = await collector.collect();
      
      expect(entries).toHaveLength(2);
      expect(entries.find(e => e.level === 'debug')).toBeUndefined();
    });
    
    it('should limit to maxEntries', async () => {
      const mockEntries: ConsoleEntry[] = Array(20).fill(null).map((_, i) => ({
        timestamp: Date.now(),
        level: 'log',
        message: `Log ${i}`,
        args: []
      }));
      
      (chrome.devtools.inspectedWindow.eval as jest.Mock).mockImplementation(
        (code, callback) => callback(mockEntries, null)
      );
      
      const entries = await collector.collect();
      
      expect(entries.length).toBeLessThanOrEqual(10);
    });
  });
  
  describe('Preview', () => {
    it('should generate preview summary', async () => {
      const mockEntries: ConsoleEntry[] = [
        { timestamp: Date.now(), level: 'error', message: 'Error 1', args: [] },
        { timestamp: Date.now(), level: 'warn', message: 'Warning 1', args: [] },
        { timestamp: Date.now(), level: 'log', message: 'Log 1', args: [] }
      ];
      
      const preview = collector.preview(mockEntries);
      
      expect(preview.summary).toContain('3 entries');
      expect(preview.summary).toContain('1 errors');
      expect(preview.summary).toContain('1 warnings');
      expect(preview.itemCount).toBe(3);
    });
  });
  
  describe('Serialization', () => {
    it('should serialize entries to text format', () => {
      const mockEntries: ConsoleEntry[] = [
        {
          timestamp: Date.now(),
          level: 'error',
          message: 'Test error',
          args: ['arg1', 'arg2'],
          stackTrace: 'Error: Test\n    at test.js:1:1',
          url: 'http://example.com/test.js',
          lineNumber: 10
        }
      ];
      
      const serialized = collector.serialize(mockEntries);
      
      expect(serialized).toContain('CONSOLE LOGS');
      expect(serialized).toContain('[ERROR] Test error');
      expect(serialized).toContain('Stack trace:');
      expect(serialized).toContain('test.js:10');
    });
  });
  
  describe('Filtering', () => {
    beforeEach(async () => {
      const mockEntries: ConsoleEntry[] = [
        { timestamp: Date.now(), level: 'error', message: 'Error in fetchData', args: [], stackTrace: 'Error...' },
        { timestamp: Date.now(), level: 'warn', message: 'Warning about API', args: [] },
        { timestamp: Date.now(), level: 'log', message: 'Normal log', args: [] }
      ];
      
      (chrome.devtools.inspectedWindow.eval as jest.Mock).mockImplementation(
        (code, callback) => callback(mockEntries, null)
      );
      
      await collector.collect();
    });
    
    it('should filter errors only', () => {
      const errors = collector.getErrorsOnly();
      
      expect(errors).toHaveLength(1);
      expect(errors[0].level).toBe('error');
    });
    
    it('should filter entries with stack traces', () => {
      const withStackTraces = collector.getEntriesWithStackTraces();
      
      expect(withStackTraces).toHaveLength(1);
      expect(withStackTraces[0].stackTrace).toBeDefined();
    });
    
    it('should search entries by text', () => {
      const results = collector.searchEntries('API');
      
      expect(results).toHaveLength(1);
      expect(results[0].message).toContain('API');
    });
  });
  
  describe('Token Estimation', () => {
    it('should estimate tokens for entries', () => {
      const mockEntries: ConsoleEntry[] = [
        { timestamp: Date.now(), level: 'log', message: 'Short message', args: [] }
      ];
      
      const tokens = collector.estimateTokens(mockEntries);
      
      expect(tokens).toBeGreaterThan(0);
    });
  });
});
