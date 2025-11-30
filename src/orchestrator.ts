/**
 * MCP Orchestrator
 * Core logic for collecting DevTools context and coordinating AI requests
 */

import { createLanguageModel, createSummarizer, estimateTokenCount } from './adapters/ai';
import { ConsoleCollector } from './collectors/console';
import { NetworkCollector } from './collectors/network';
import { ElementsCollector } from './collectors/elements';
import type { BaseCollector } from './collectors/types';

export interface OrchestratorConfig {
  maxTokens: number;
  aggressiveSummarization: boolean;
  autoIncludeContexts: boolean;
  sendSensitive: boolean;
}

export interface QueryContext {
  [key: string]: any;
  console?: any;
  network?: any;
  elements?: any;
  sources?: any;
  performance?: any;
  application?: any;
}

export interface OrchestratorRequest {
  query: string;
  explicitContexts?: string[]; // User-specified contexts to include
  conversationHistory?: Array<{ role: string; text: string }>;
}

export interface OrchestratorResponse {
  markdown: string;
  actions?: any;
  contextsUsed: string[];
  tokenCount: number;
  querySummary?: string;
}

export class Orchestrator {
  private config: OrchestratorConfig;
  private collectors: Map<string, BaseCollector>;
  
  // Heuristic patterns for context selection
  private readonly CONTEXT_PATTERNS = {
    console: [/error/i, /uncaught/i, /stack/i, /exception/i, /warning/i, /failed/i],
    network: [/cors/i, /fetch/i, /post/i, /get/i, /\d{3}/, /timeout/i, /request/i, /api/i],
    elements: [/render/i, /layout/i, /visible/i, /display/i, /z-index/i, /css/i, /style/i],
    performance: [/performance/i, /slow/i, /jank/i, /fps/i, /fcp/i, /lcp/i, /cls/i],
    application: [/cookie/i, /localstorage/i, /sessionstorage/i, /auth/i, /token/i]
  };
  
  constructor(config: Partial<OrchestratorConfig> = {}) {
    this.config = {
      maxTokens: config.maxTokens ?? 100000,
      aggressiveSummarization: config.aggressiveSummarization ?? false,
      autoIncludeContexts: config.autoIncludeContexts ?? false,
      sendSensitive: config.sendSensitive ?? false
    };
    
    // Initialize collectors
    this.collectors = new Map();
    this.collectors.set('console', new ConsoleCollector());
    this.collectors.set('network', new NetworkCollector());
    this.collectors.set('elements', new ElementsCollector());
  }
  
  /**
   * Main orchestration method
   */
  async processQuery(request: OrchestratorRequest): Promise<OrchestratorResponse> {
    console.log('Processing query:', request.query);
    
    // Step 1: Analyze query intent using summarizer
    const querySummary = await this.analyzeQueryIntent(request.query);
    console.log('Query summary:', querySummary);
    
    // Step 2: Determine which contexts to collect
    const contextsToCollect = request.explicitContexts || 
      this.selectContexts(request.query, querySummary);
    console.log('Selected contexts:', contextsToCollect);
    
    // Step 3: Collect context data
    const collectedContext = await this.collectContexts(contextsToCollect);
    
    // Step 4: Estimate tokens and chunk if necessary
    const { context, tokenCount } = await this.prepareContext(
      collectedContext,
      request.query
    );
    
    // Step 5: Build LLM request
    const llmRequest = this.buildLLMRequest(
      request.query,
      querySummary,
      context,
      request.conversationHistory
    );
    
    console.log('LLM request prepared, estimated tokens:', tokenCount);
    
    // Step 6: Send to LLM
    const llmResponse = await this.queryLLM(llmRequest);
    
    // Step 7: Parse response
    const { markdown, actions } = this.parseResponse(llmResponse);
    
    return {
      markdown,
      actions,
      contextsUsed: contextsToCollect,
      tokenCount,
      querySummary
    };
  }
  
  /**
   * Analyze query intent using summarizer
   */
  private async analyzeQueryIntent(query: string): Promise<string> {
    try {
      const summarizer = await createSummarizer({
        type: 'key-points',
        format: 'plain-text',
        length: 'short'
      });
      
      const context = `
        Analyze this developer query and identify:
        1. Primary intent (debugging, analysis, optimization, question)
        2. Relevant DevTools domains (Console, Network, Elements, Sources, Performance, Application)
        3. Key terms and error patterns
        
        Query: ${query}
      `;
      
      const summary = await summarizer.summarize(query, { context });
      summarizer.destroy();
      
      return summary;
    } catch (error) {
      console.error('Failed to analyze query intent:', error);
      // Fallback to simple keyword extraction
      return `Keywords: ${this.extractKeywords(query).join(', ')}`;
    }
  }
  
  /**
   * Select which contexts to collect based on query
   */
  private selectContexts(query: string, summary: string): string[] {
    const contexts: Set<string> = new Set();
    const combinedText = `${query} ${summary}`.toLowerCase();
    
    // Check patterns for each context type
    for (const [contextName, patterns] of Object.entries(this.CONTEXT_PATTERNS)) {
      for (const pattern of patterns) {
        if (pattern.test(combinedText)) {
          contexts.add(contextName);
          break;
        }
      }
    }
    
    // Default: if no specific patterns matched, include console and network
    if (contexts.size === 0) {
      contexts.add('console');
      contexts.add('network');
    }
    
    return Array.from(contexts);
  }
  
  /**
   * Collect data from selected contexts
   */
  private async collectContexts(contextNames: string[]): Promise<QueryContext> {
    const context: QueryContext = {};
    
    for (const name of contextNames) {
      const collector = this.collectors.get(name);
      if (collector) {
        try {
          context[name] = await collector.collect();
        } catch (error) {
          console.error(`Failed to collect ${name}:`, error);
          context[name] = null;
        }
      }
    }
    
    return context;
  }
  
  /**
   * Prepare context with token management
   */
  private async prepareContext(
    context: QueryContext,
    query: string
  ): Promise<{ context: any; tokenCount: number }> {
    // Serialize each context
    const serialized: any = {};
    let totalTokens = 0;
    
    for (const [name, data] of Object.entries(context)) {
      if (!data) continue;
      
      const collector = this.collectors.get(name);
      if (collector) {
        const serializedData = collector.serialize(data);
        const tokens = estimateTokenCount(serializedData);
        
        serialized[name] = {
          raw: serializedData,
          meta: collector.preview(data),
          tokens
        };
        
        totalTokens += tokens;
      }
    }
    
    // Add query tokens
    totalTokens += estimateTokenCount(query);
    
    // If over limit, apply chunking/summarization
    if (totalTokens > this.config.maxTokens) {
      console.log(`Token count (${totalTokens}) exceeds limit (${this.config.maxTokens}), applying reduction`);
      return await this.reduceContext(serialized, this.config.maxTokens);
    }
    
    return { context: serialized, tokenCount: totalTokens };
  }
  
  /**
   * Reduce context size through summarization or chunking
   */
  private async reduceContext(
    context: any,
    maxTokens: number
  ): Promise<{ context: any; tokenCount: number }> {
    // Strategy: Prioritize by relevance, then summarize largest contexts
    
    // Sort by token count (largest first)
    const sorted = Object.entries(context).sort((a: any, b: any) => b[1].tokens - a[1].tokens);
    
    let totalTokens = 0;
    const reduced: any = {};
    
    for (const [name, data] of sorted as any) {
      const tokens = data.tokens;
      
      if (totalTokens + tokens <= maxTokens) {
        // Fits within limit, include as-is
        reduced[name] = data;
        totalTokens += tokens;
      } else if (this.config.aggressiveSummarization) {
        // Summarize this context
        try {
          const summarizer = await createSummarizer({
            type: 'key-points',
            length: 'short'
          });
          
          const summary = await summarizer.summarize(data.raw);
          summarizer.destroy();
          
          const summaryTokens = estimateTokenCount(summary);
          
          if (totalTokens + summaryTokens <= maxTokens) {
            reduced[name] = {
              raw: summary,
              meta: { ...data.meta, summarized: true },
              tokens: summaryTokens
            };
            totalTokens += summaryTokens;
          }
        } catch (error) {
          console.error(`Failed to summarize ${name}:`, error);
        }
      }
    }
    
    return { context: reduced, tokenCount: totalTokens };
  }
  
  /**
   * Build structured LLM request
   */
  private buildLLMRequest(
    query: string,
    querySummary: string,
    context: any,
    history?: Array<{ role: string; text: string }>
  ): string {
    const request = {
      query,
      query_summary: querySummary,
      conversation_history: history || [],
      context,
      settings: {
        theme: 'dark',
        ui_variant: 'neumorphic',
        primary_color: '#000000',
        send_sensitive: this.config.sendSensitive,
        max_tokens_estimate: this.config.maxTokens
      },
      task: this.inferTask(query),
      instructions: this.getInstructions()
    };
    
    return JSON.stringify(request, null, 2);
  }
  
  /**
   * Infer task type from query
   */
  private inferTask(query: string): string {
    const lowerQuery = query.toLowerCase();
    
    if (lowerQuery.includes('fix') || lowerQuery.includes('patch')) {
      return 'generate-fix';
    }
    if (lowerQuery.includes('replay') || lowerQuery.includes('retry')) {
      return 'replay-network';
    }
    if (lowerQuery.includes('performance') || lowerQuery.includes('slow')) {
      return 'performance-analysis';
    }
    
    return 'analysis';
  }
  
  /**
   * Get LLM instructions template
   */
  private getInstructions(): string {
    return `You are a DevTools AI assistant. Analyze the provided context and query.

IMPORTANT OUTPUT REQUIREMENTS:
1. Respond in Markdown format
2. Include code blocks with language hints where applicable
3. Be specific and actionable
4. At the end, include an HTML comment with actions in JSON format:
   <!--ACTIONS
   {
     "type": "apply_patch" | "generate_test_case" | "replay_network_subset" | "performance_advice" | "run_steps",
     "explain": "Brief explanation",
     ... other action-specific fields
   }
   -->

For code fixes, use this action format:
{
  "type": "apply_patch",
  "patches": [
    {
      "file": "src/app.js",
      "startLine": 10,
      "endLine": 15,
      "replacement": "// new code here"
    }
  ],
  "explain": "Fixed null pointer exception"
}

Be precise and helpful. Focus on the most likely root cause.`;
  }
  
  /**
   * Query the LLM
   */
  private async queryLLM(request: string): Promise<string> {
    try {
      const model = await createLanguageModel({
        temperature: 0.7,
        topK: 40
      });
      
      const response = await model.prompt(request);
      model.destroy();
      
      return response;
    } catch (error) {
      console.error('LLM query failed:', error);
      throw error;
    }
  }
  
  /**
   * Parse LLM response to extract markdown and actions
   */
  private parseResponse(response: string): { markdown: string; actions?: any } {
    // Extract actions from HTML comment
    const actionsMatch = response.match(/<!--ACTIONS\s*\n([\s\S]*?)\n-->/);
    
    let actions = undefined;
    let markdown = response;
    
    if (actionsMatch) {
      try {
        actions = JSON.parse(actionsMatch[1]);
        // Remove actions comment from markdown
        markdown = response.replace(/<!--ACTIONS[\s\S]*?-->\s*$/, '').trim();
      } catch (error) {
        console.error('Failed to parse actions:', error);
      }
    }
    
    return { markdown, actions };
  }
  
  /**
   * Extract keywords from text
   */
  private extractKeywords(text: string): string[] {
    const words = text.toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 3);
    
    // Remove common words
    const stopWords = new Set(['that', 'this', 'with', 'from', 'have', 'what', 'where', 'when']);
    return words.filter(w => !stopWords.has(w)).slice(0, 10);
  }
  
  /**
   * Update configuration
   */
  updateConfig(config: Partial<OrchestratorConfig>): void {
    this.config = { ...this.config, ...config };
  }
}
