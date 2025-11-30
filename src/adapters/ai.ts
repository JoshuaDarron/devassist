/**
 * AI Adapter
 * Wrapper around Chrome's built-in AI APIs (experimental)
 * Provides fallback stubs for testing and development
 */

export interface AICapabilities {
  available: 'readily' | 'after-download' | 'no';
  defaultTemperature?: number;
  defaultTopK?: number;
  maxTopK?: number;
}

export interface AILanguageModel {
  prompt(input: string): Promise<string>;
  promptStreaming(input: string): ReadableStream;
  countPromptTokens(input: string): Promise<number>;
  destroy(): void;
}

export interface AISummarizer {
  summarize(text: string, options?: { context?: string }): Promise<string>;
  summarizeStreaming(text: string, options?: { context?: string }): ReadableStream;
  destroy(): void;
}

/**
 * Check if browser AI is available
 */
export async function checkAIAvailability(): Promise<AICapabilities> {
  try {
    // Check for Chrome's AI API
    const ai = (window as any).ai;
    
    if (!ai || !ai.languageModel) {
      return { available: 'no' };
    }
    
    const capabilities = await ai.languageModel.capabilities();
    return capabilities;
  } catch (error) {
    console.warn('AI API not available:', error);
    return { available: 'no' };
  }
}

/**
 * Create a language model instance
 */
export async function createLanguageModel(options?: {
  temperature?: number;
  topK?: number;
}): Promise<AILanguageModel> {
  try {
    const ai = (window as any).ai;
    
    if (!ai || !ai.languageModel) {
      console.warn('AI API not available, using stub');
      return createStubLanguageModel();
    }
    
    const model = await ai.languageModel.create(options);
    return model;
  } catch (error) {
    console.error('Failed to create language model:', error);
    return createStubLanguageModel();
  }
}

/**
 * Create a summarizer instance
 */
export async function createSummarizer(options?: {
  type?: 'tl;dr' | 'key-points' | 'teaser' | 'headline';
  format?: 'plain-text' | 'markdown';
  length?: 'short' | 'medium' | 'long';
}): Promise<AISummarizer> {
  try {
    const ai = (window as any).ai;
    
    if (!ai || !ai.summarizer) {
      console.warn('Summarizer API not available, using stub');
      return createStubSummarizer();
    }
    
    const summarizer = await ai.summarizer.create(options);
    return summarizer;
  } catch (error) {
    console.error('Failed to create summarizer:', error);
    return createStubSummarizer();
  }
}

/**
 * Stub language model for testing/fallback
 */
function createStubLanguageModel(): AILanguageModel {
  return {
    async prompt(input: string): Promise<string> {
      console.warn('Using stub AI model - enable Chrome AI features for real responses');
      
      // Simple pattern matching for demo purposes
      if (input.toLowerCase().includes('error') || input.toLowerCase().includes('500')) {
        return `## Analysis

I've analyzed the context you provided. This appears to be a server error (500 Internal Server Error).

**Likely causes:**
1. Backend service issue
2. Database connection problem
3. Unhandled exception in server code

**Suggested actions:**
1. Check server logs for stack traces
2. Verify database connectivity
3. Review recent code changes

\`\`\`javascript
// Example fix: Add error handling
try {
  await fetchData();
} catch (error) {
  console.error('Failed to fetch:', error);
  // Implement retry logic or graceful fallback
}
\`\`\`

<!--ACTIONS
{
  "type": "generate_test_case",
  "explain": "Added error handling wrapper"
}
-->`;
      }
      
      return `## Response

This is a **stub response** because the Chrome AI API is not available.

To enable real AI responses:
1. Use Chrome Canary (version 122+)
2. Enable chrome://flags/#optimization-guide-on-device-model
3. Enable chrome://flags/#prompt-api-for-gemini-nano
4. Restart Chrome

Your query: "${input.substring(0, 100)}..."

<!--ACTIONS
{
  "type": "info",
  "explain": "Stub response - enable Chrome AI features for real analysis"
}
-->`;
    },
    
    promptStreaming(input: string): ReadableStream {
      return new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode('Stub streaming response...'));
          controller.close();
        }
      });
    },
    
    async countPromptTokens(input: string): Promise<number> {
      // Rough estimate: ~4 chars per token
      return Math.ceil(input.length / 4);
    },
    
    destroy() {
      // Cleanup
    }
  };
}

/**
 * Stub summarizer for testing/fallback
 */
function createStubSummarizer(): AISummarizer {
  return {
    async summarize(text: string, options?: { context?: string }): Promise<string> {
      console.warn('Using stub summarizer');
      
      // Simple extractive summary: first sentence + keywords
      const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
      const firstSentence = sentences[0]?.trim() || 'No content';
      const keywords = extractKeywords(text);
      
      return `${firstSentence}. Key terms: ${keywords.join(', ')}`;
    },
    
    summarizeStreaming(text: string, options?: { context?: string }): ReadableStream {
      const self = this;
      return new ReadableStream({
        async start(controller) {
          const summary = await self.summarize(text, options);
          controller.enqueue(new TextEncoder().encode(summary));
          controller.close();
        }
      });
    },
    
    destroy() {
      // Cleanup
    }
  };
}

/**
 * Simple keyword extraction
 */
function extractKeywords(text: string): string[] {
  const words = text.toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 4);
  
  const frequency: { [key: string]: number } = {};
  words.forEach(word => {
    frequency[word] = (frequency[word] || 0) + 1;
  });
  
  return Object.entries(frequency)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([word]) => word);
}

/**
 * Estimate token count for text
 */
export function estimateTokenCount(text: string): number {
  // Rough estimate: ~4 characters per token on average
  // More accurate: count words and add overhead for punctuation
  const words = text.split(/\s+/).length;
  const chars = text.length;
  return Math.ceil(Math.max(words * 1.3, chars / 4));
}

/**
 * Check if AI features are enabled
 */
export async function getAIStatus(): Promise<{
  languageModel: boolean;
  summarizer: boolean;
  message: string;
}> {
  const capabilities = await checkAIAvailability();
  
  let message = '';
  if (capabilities.available === 'no') {
    message = 'Chrome AI features are not available. Enable chrome://flags/#optimization-guide-on-device-model and chrome://flags/#prompt-api-for-gemini-nano';
  } else if (capabilities.available === 'after-download') {
    message = 'Chrome AI model is downloading. Please wait and try again.';
  } else {
    message = 'Chrome AI features are ready';
  }
  
  return {
    languageModel: capabilities.available === 'readily',
    summarizer: capabilities.available === 'readily',
    message
  };
}
