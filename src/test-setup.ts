/**
 * Jest Test Setup
 */

// Mock Chrome APIs
(globalThis as any).chrome = {
  devtools: {
    inspectedWindow: {
      eval: jest.fn((code, callback) => callback(null, null)),
      tabId: 123
    },
    panels: {
      create: jest.fn()
    }
  },
  runtime: {
    onInstalled: {
      addListener: jest.fn()
    },
    onMessage: {
      addListener: jest.fn()
    },
    getManifest: jest.fn(() => ({ version: '1.0.0' })),
    getPlatformInfo: jest.fn((callback) => callback({ os: 'mac' }))
  },
  storage: {
    local: {
      get: jest.fn((keys, callback) => callback({})),
      set: jest.fn((items, callback) => callback?.())
    }
  },
  permissions: {
    request: jest.fn((perms, callback) => callback(true))
  },
  scripting: {
    executeScript: jest.fn(() => Promise.resolve([{ result: null }]))
  }
} as any;

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

// Mock AI APIs
(window as any).ai = {
  languageModel: {
    capabilities: jest.fn(async () => ({ available: 'readily' })),
    create: jest.fn(async () => ({
      prompt: jest.fn(async () => 'Mock AI response'),
      promptStreaming: jest.fn(() => new ReadableStream()),
      countPromptTokens: jest.fn(async () => 100),
      destroy: jest.fn()
    }))
  },
  summarizer: {
    create: jest.fn(async () => ({
      summarize: jest.fn(async () => 'Mock summary'),
      summarizeStreaming: jest.fn(() => new ReadableStream()),
      destroy: jest.fn()
    }))
  }
};
