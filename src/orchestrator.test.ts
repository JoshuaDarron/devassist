/**
 * Orchestrator Tests
 */

import { Orchestrator } from '../orchestrator';

describe('Orchestrator', () => {
  let orchestrator: Orchestrator;
  
  beforeEach(() => {
    orchestrator = new Orchestrator({
      maxTokens: 10000,
      aggressiveSummarization: false,
      autoIncludeContexts: false,
      sendSensitive: false
    });
  });
  
  describe('Context Selection', () => {
    it('should select console context for error queries', () => {
      const contexts = (orchestrator as any).selectContexts(
        'Why am I getting an error?',
        'error debugging'
      );
      
      expect(contexts).toContain('console');
    });
    
    it('should select network context for API queries', () => {
      const contexts = (orchestrator as any).selectContexts(
        'Why is my POST request failing with 500?',
        'network request 500'
      );
      
      expect(contexts).toContain('network');
      expect(contexts).toContain('console');
    });
    
    it('should select elements context for CSS queries', () => {
      const contexts = (orchestrator as any).selectContexts(
        'Why is this button not visible?',
        'css display visibility'
      );
      
      expect(contexts).toContain('elements');
    });
    
    it('should select performance context for performance queries', () => {
      const contexts = (orchestrator as any).selectContexts(
        'Why is my page slow?',
        'performance slow'
      );
      
      expect(contexts).toContain('performance');
    });
    
    it('should default to console and network for generic queries', () => {
      const contexts = (orchestrator as any).selectContexts(
        'What is wrong with my app?',
        'general query'
      );
      
      expect(contexts).toContain('console');
      expect(contexts).toContain('network');
    });
  });
  
  describe('Task Inference', () => {
    it('should infer generate-fix task', () => {
      const task = (orchestrator as any).inferTask('Fix this bug');
      expect(task).toBe('generate-fix');
    });
    
    it('should infer replay-network task', () => {
      const task = (orchestrator as any).inferTask('Replay the failed request');
      expect(task).toBe('replay-network');
    });
    
    it('should infer performance-analysis task', () => {
      const task = (orchestrator as any).inferTask('Analyze performance');
      expect(task).toBe('performance-analysis');
    });
    
    it('should default to analysis task', () => {
      const task = (orchestrator as any).inferTask('What happened?');
      expect(task).toBe('analysis');
    });
  });
  
  describe('Keyword Extraction', () => {
    it('should extract relevant keywords', () => {
      const keywords = (orchestrator as any).extractKeywords(
        'My API request is failing with CORS error'
      );
      
      expect(keywords).toContain('request');
      expect(keywords).toContain('failing');
      expect(keywords).toContain('cors');
      expect(keywords).toContain('error');
    });
    
    it('should filter out stop words', () => {
      const keywords = (orchestrator as any).extractKeywords(
        'What is this that with from'
      );
      
      expect(keywords).not.toContain('what');
      expect(keywords).not.toContain('that');
      expect(keywords).not.toContain('this');
    });
  });
  
  describe('Response Parsing', () => {
    it('should parse markdown and actions from response', () => {
      const response = `## Analysis

This is the analysis.

\`\`\`javascript
console.log('test');
\`\`\`

<!--ACTIONS
{
  "type": "apply_patch",
  "explain": "Test patch"
}
-->`;
      
      const { markdown, actions } = (orchestrator as any).parseResponse(response);
      
      expect(markdown).toContain('## Analysis');
      expect(markdown).not.toContain('<!--ACTIONS');
      expect(actions).toEqual({
        type: 'apply_patch',
        explain: 'Test patch'
      });
    });
    
    it('should handle response without actions', () => {
      const response = '## Analysis\n\nNo actions needed.';
      
      const { markdown, actions } = (orchestrator as any).parseResponse(response);
      
      expect(markdown).toBe(response);
      expect(actions).toBeUndefined();
    });
  });
  
  describe('Configuration', () => {
    it('should update configuration', () => {
      orchestrator.updateConfig({ maxTokens: 50000 });
      
      expect((orchestrator as any).config.maxTokens).toBe(50000);
    });
    
    it('should preserve other config when updating', () => {
      const original = (orchestrator as any).config.sendSensitive;
      
      orchestrator.updateConfig({ maxTokens: 50000 });
      
      expect((orchestrator as any).config.sendSensitive).toBe(original);
    });
  });
  
  describe('Process Query', () => {
    it('should process a simple query', async () => {
      const response = await orchestrator.processQuery({
        query: 'What errors do I have?'
      });
      
      expect(response).toHaveProperty('markdown');
      expect(response).toHaveProperty('contextsUsed');
      expect(response).toHaveProperty('tokenCount');
      expect(response.contextsUsed).toContain('console');
    });
    
    it('should respect explicit contexts', async () => {
      const response = await orchestrator.processQuery({
        query: 'Analyze my page',
        explicitContexts: ['network', 'performance']
      });
      
      expect(response.contextsUsed).toEqual(['network', 'performance']);
    });
    
    it('should handle conversation history', async () => {
      const response = await orchestrator.processQuery({
        query: 'Tell me more',
        conversationHistory: [
          { role: 'user', text: 'What is wrong?' },
          { role: 'assistant', text: 'There is an error.' }
        ]
      });
      
      expect(response).toHaveProperty('markdown');
    });
  });
});
