/**
 * AI Adapter Tests
 */

import {
  checkAIAvailability,
  createLanguageModel,
  createSummarizer,
  estimateTokenCount,
  getAIStatus
} from '../adapters/ai';

describe('AI Adapter', () => {
  describe('checkAIAvailability', () => {
    it('should detect available AI', async () => {
      const capabilities = await checkAIAvailability();
      
      expect(capabilities).toHaveProperty('available');
      expect(['readily', 'after-download', 'no']).toContain(capabilities.available);
    });
  });
  
  describe('createLanguageModel', () => {
    it('should create a language model', async () => {
      const model = await createLanguageModel();
      
      expect(model).toHaveProperty('prompt');
      expect(model).toHaveProperty('destroy');
      expect(typeof model.prompt).toBe('function');
    });
    
    it('should generate responses', async () => {
      const model = await createLanguageModel();
      const response = await model.prompt('Test query');
      
      expect(typeof response).toBe('string');
      expect(response.length).toBeGreaterThan(0);
      
      model.destroy();
    });
    
    it('should count tokens', async () => {
      const model = await createLanguageModel();
      const count = await model.countPromptTokens('This is a test message');
      
      expect(count).toBeGreaterThan(0);
      
      model.destroy();
    });
  });
  
  describe('createSummarizer', () => {
    it('should create a summarizer', async () => {
      const summarizer = await createSummarizer();
      
      expect(summarizer).toHaveProperty('summarize');
      expect(summarizer).toHaveProperty('destroy');
    });
    
    it('should summarize text', async () => {
      const summarizer = await createSummarizer();
      
      const longText = `
        This is a very long piece of text that needs to be summarized.
        It contains multiple sentences and paragraphs.
        The summarizer should extract the key points and create a concise summary.
        This is important for managing context size in AI requests.
      `;
      
      const summary = await summarizer.summarize(longText);
      
      expect(typeof summary).toBe('string');
      expect(summary.length).toBeLessThan(longText.length);
      
      summarizer.destroy();
    });
  });
  
  describe('estimateTokenCount', () => {
    it('should estimate tokens for short text', () => {
      const text = 'Hello world';
      const tokens = estimateTokenCount(text);
      
      expect(tokens).toBeGreaterThan(0);
      expect(tokens).toBeLessThan(10);
    });
    
    it('should estimate tokens for longer text', () => {
      const text = 'This is a much longer piece of text that should have more tokens. '.repeat(10);
      const tokens = estimateTokenCount(text);
      
      expect(tokens).toBeGreaterThan(50);
    });
    
    it('should handle empty string', () => {
      const tokens = estimateTokenCount('');
      
      expect(tokens).toBe(0);
    });
  });
  
  describe('getAIStatus', () => {
    it('should return AI status', async () => {
      const status = await getAIStatus();
      
      expect(status).toHaveProperty('languageModel');
      expect(status).toHaveProperty('summarizer');
      expect(status).toHaveProperty('message');
      expect(typeof status.languageModel).toBe('boolean');
      expect(typeof status.message).toBe('string');
    });
  });
});
