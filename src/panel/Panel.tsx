/**
 * Main Panel Component
 * DevAssist UI with Cirus styling
 */

import React, { useState, useEffect, useRef } from 'react';
import { marked } from 'marked';
import { Orchestrator, OrchestratorResponse } from '../orchestrator';
import { getAIStatus } from '../adapters/ai';
import '../styles/cirus-ui.css';

interface Message {
  role: 'user' | 'assistant';
  text: string;
  markdown?: string;
  actions?: any;
  contextsUsed?: string[];
  tokenCount?: number;
  timestamp: number;
}

interface Settings {
  theme: 'light' | 'dark' | 'auto';
  uiVariant: 'neumorphic' | 'prism';
  primaryColor: string;
  sendSensitive: boolean;
  maxTokens: number;
  autoIncludeContexts: boolean;
  aggressiveSummarization: boolean;
}

export const Panel: React.FC = () => {
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [settings, setSettings] = useState<Settings>({
    theme: 'auto',
    uiVariant: 'neumorphic',
    primaryColor: '#000000',
    sendSensitive: false,
    maxTokens: 100000,
    autoIncludeContexts: false,
    aggressiveSummarization: false
  });
  const [showSettings, setShowSettings] = useState(false);
  const [selectedContexts, setSelectedContexts] = useState<string[]>([]);
  const [aiStatus, setAIStatus] = useState<{ languageModel: boolean; summarizer: boolean; message: string } | null>(null);
  const [showContextPreview, setShowContextPreview] = useState(false);
  
  const orchestratorRef = useRef<Orchestrator>(new Orchestrator());
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Initialize theme
  useEffect(() => {
    applyTheme();
    checkAIStatus();
    loadSettings();
    loadConversationHistory();
  }, []);
  
  useEffect(() => {
    applyTheme();
  }, [settings.theme, settings.primaryColor]);
  
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);
  
  const applyTheme = () => {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const theme = settings.theme === 'auto' ? (prefersDark ? 'dark' : 'light') : settings.theme;
    
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.style.setProperty('--primary-color', settings.primaryColor);
  };
  
  const checkAIStatus = async () => {
    const status = await getAIStatus();
    setAIStatus(status);
  };
  
  const loadSettings = () => {
    chrome.storage.local.get(['settings'], (result) => {
      if (result.settings) {
        setSettings({ ...settings, ...result.settings });
      }
    });
  };
  
  const saveSettings = (newSettings: Settings) => {
    chrome.storage.local.set({ settings: newSettings });
    setSettings(newSettings);
    orchestratorRef.current.updateConfig({
      maxTokens: newSettings.maxTokens,
      aggressiveSummarization: newSettings.aggressiveSummarization,
      autoIncludeContexts: newSettings.autoIncludeContexts,
      sendSensitive: newSettings.sendSensitive
    });
  };
  
  const loadConversationHistory = () => {
    chrome.storage.local.get(['conversations'], (result) => {
      if (result.conversations && result.conversations.length > 0) {
        // Load most recent conversation
        const recent = result.conversations[result.conversations.length - 1];
        if (recent.messages) {
          setMessages(recent.messages);
        }
      }
    });
  };
  
  const saveConversation = (msgs: Message[]) => {
    chrome.storage.local.get(['conversations'], (result) => {
      const conversations = result.conversations || [];
      const now = new Date().toISOString();
      
      // Update or create conversation for current session
      const currentUrl = chrome.devtools.inspectedWindow.tabId;
      const existing = conversations.find((c: any) => c.tabId === currentUrl && c.session === 'current');
      
      if (existing) {
        existing.messages = msgs;
        existing.updatedAt = now;
      } else {
        conversations.push({
          tabId: currentUrl,
          session: 'current',
          messages: msgs,
          createdAt: now,
          updatedAt: now
        });
      }
      
      chrome.storage.local.set({ conversations });
    });
  };
  
  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    
    if (!query.trim() || loading) return;
    
    const userMessage: Message = {
      role: 'user',
      text: query,
      timestamp: Date.now()
    };
    
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setLoading(true);
    setQuery('');
    
    try {
      const response: OrchestratorResponse = await orchestratorRef.current.processQuery({
        query: userMessage.text,
        explicitContexts: selectedContexts.length > 0 ? selectedContexts : undefined,
        conversationHistory: messages.slice(-5).map(m => ({ role: m.role, text: m.text }))
      });
      
      const assistantMessage: Message = {
        role: 'assistant',
        text: response.markdown,
        markdown: response.markdown,
        actions: response.actions,
        contextsUsed: response.contextsUsed,
        tokenCount: response.tokenCount,
        timestamp: Date.now()
      };
      
      const updatedMessages = [...newMessages, assistantMessage];
      setMessages(updatedMessages);
      saveConversation(updatedMessages);
    } catch (error: any) {
      const errorMessage: Message = {
        role: 'assistant',
        text: `Error: ${error.message}\n\nPlease ensure Chrome AI features are enabled.`,
        markdown: `## Error\n\n${error.message}\n\nPlease ensure Chrome AI features are enabled.`,
        timestamp: Date.now()
      };
      
      const updatedMessages = [...newMessages, errorMessage];
      setMessages(updatedMessages);
    } finally {
      setLoading(false);
    }
  };
  
  const handleQuickAction = (action: string) => {
    switch (action) {
      case 'ask':
        setQuery('Analyze the current page for issues');
        break;
      case 'errors':
        setQuery('Show me all errors and warnings');
        setSelectedContexts(['console']);
        break;
      case 'network':
        setQuery('Analyze failed network requests');
        setSelectedContexts(['network']);
        break;
      case 'performance':
        setQuery('Analyze page performance');
        setSelectedContexts(['performance']);
        break;
      case 'clear':
        setMessages([]);
        saveConversation([]);
        break;
    }
  };
  
  const toggleContext = (context: string) => {
    setSelectedContexts(prev =>
      prev.includes(context)
        ? prev.filter(c => c !== context)
        : [...prev, context]
    );
  };
  
  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
  };
  
  const renderMarkdown = (text: string) => {
    const html = marked(text, { breaks: true });
    
    // Post-process to add copy buttons to code blocks
    const div = document.createElement('div');
    div.innerHTML = html as string;
    
    const codeBlocks = div.querySelectorAll('pre code');
    codeBlocks.forEach((block) => {
      const pre = block.parentElement;
      if (pre) {
        const wrapper = document.createElement('div');
        wrapper.className = 'code-block';
        
        const copyBtn = document.createElement('button');
        copyBtn.className = 'neumorphic-button';
        copyBtn.textContent = 'Copy';
        copyBtn.style.cssText = 'position: absolute; top: 8px; right: 8px; padding: 4px 8px; font-size: 12px;';
        copyBtn.onclick = () => copyCode(block.textContent || '');
        
        wrapper.style.position = 'relative';
        pre.parentNode?.insertBefore(wrapper, pre);
        wrapper.appendChild(pre);
        wrapper.appendChild(copyBtn);
      }
    });
    
    return { __html: div.innerHTML };
  };
  
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      padding: '16px',
      gap: '16px'
    }}>
      {/* Top Bar */}
      <div className="neumorphic-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 20px' }}>
        <h1 style={{ margin: 0, fontSize: '18px', fontWeight: 600 }}>DevAssist</h1>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          {aiStatus && !aiStatus.languageModel && (
            <div className="badge" style={{ background: '#f59e0b', color: 'white' }}>
              AI Unavailable
            </div>
          )}
          <button
            className="neumorphic-button"
            onClick={() => setShowSettings(!showSettings)}
          >
            Settings
          </button>
        </div>
      </div>
      
      {/* AI Status Warning */}
      {aiStatus && !aiStatus.languageModel && (
        <div className="neumorphic-card" style={{ padding: '16px', background: 'rgba(245, 158, 11, 0.1)' }}>
          <p style={{ margin: 0, fontSize: '14px' }}>{aiStatus.message}</p>
        </div>
      )}
      
      {/* Settings Panel */}
      {showSettings && (
        <div className="neumorphic-card" style={{ padding: '20px' }}>
          <h3 style={{ marginTop: 0 }}>Settings</h3>
          
          <div style={{ display: 'grid', gap: '16px' }}>
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Send Sensitive Data</span>
              <div className="toggle-switch">
                <input
                  type="checkbox"
                  checked={settings.sendSensitive}
                  onChange={(e) => saveSettings({ ...settings, sendSensitive: e.target.checked })}
                />
                <span className="toggle-slider"></span>
              </div>
            </label>
            
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Auto-Include Contexts</span>
              <div className="toggle-switch">
                <input
                  type="checkbox"
                  checked={settings.autoIncludeContexts}
                  onChange={(e) => saveSettings({ ...settings, autoIncludeContexts: e.target.checked })}
                />
                <span className="toggle-slider"></span>
              </div>
            </label>
            
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Aggressive Summarization</span>
              <div className="toggle-switch">
                <input
                  type="checkbox"
                  checked={settings.aggressiveSummarization}
                  onChange={(e) => saveSettings({ ...settings, aggressiveSummarization: e.target.checked })}
                />
                <span className="toggle-slider"></span>
              </div>
            </label>
            
            <label>
              <span>Max Tokens: {settings.maxTokens}</span>
              <input
                type="range"
                min="10000"
                max="200000"
                step="10000"
                value={settings.maxTokens}
                onChange={(e) => saveSettings({ ...settings, maxTokens: parseInt(e.target.value) })}
                className="neumorphic-inset"
                style={{ width: '100%', marginTop: '8px' }}
              />
            </label>
          </div>
        </div>
      )}
      
      {/* Main Content */}
      <div style={{ display: 'flex', flex: 1, gap: '16px', overflow: 'hidden' }}>
        {/* Left: Query Input */}
        <div style={{ width: '300px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div className="neumorphic-card" style={{ padding: '16px' }}>
            <h3 style={{ marginTop: 0, fontSize: '14px', marginBottom: '12px' }}>Quick Actions</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button className="neumorphic-button" onClick={() => handleQuickAction('ask')}>
                Ask
              </button>
              <button className="neumorphic-button" onClick={() => handleQuickAction('errors')}>
                Show Errors
              </button>
              <button className="neumorphic-button" onClick={() => handleQuickAction('network')}>
                Network Issues
              </button>
              <button className="neumorphic-button" onClick={() => handleQuickAction('performance')}>
                Performance
              </button>
              <button className="neumorphic-button" onClick={() => handleQuickAction('clear')}>
                Clear
              </button>
            </div>
          </div>
          
          <div className="neumorphic-card" style={{ padding: '16px' }}>
            <h3 style={{ marginTop: 0, fontSize: '14px', marginBottom: '12px' }}>Include Contexts</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {['console', 'network', 'elements', 'performance'].map(ctx => (
                <label key={ctx} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={selectedContexts.includes(ctx)}
                    onChange={() => toggleContext(ctx)}
                  />
                  <span style={{ textTransform: 'capitalize' }}>{ctx}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
        
        {/* Middle: Conversation */}
        <div className="neumorphic-card" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
            {messages.length === 0 && (
              <div style={{ textAlign: 'center', padding: '40px', opacity: 0.6 }}>
                <p>Ask me anything about your page...</p>
              </div>
            )}
            
            {messages.map((msg, idx) => (
              <div key={idx} style={{ marginBottom: '24px' }}>
                <div style={{ fontWeight: 600, marginBottom: '8px', opacity: 0.8 }}>
                  {msg.role === 'user' ? 'You' : 'DevAssist'}
                </div>
                {msg.role === 'user' ? (
                  <div className="neumorphic-inset" style={{ padding: '12px' }}>
                    {msg.text}
                  </div>
                ) : (
                  <div className="neumorphic-card prism-gradient" style={{ padding: '16px' }}>
                    <div dangerouslySetInnerHTML={renderMarkdown(msg.markdown || msg.text)} />
                    {msg.contextsUsed && (
                      <div style={{ marginTop: '12px', fontSize: '12px', opacity: 0.7 }}>
                        Contexts: {msg.contextsUsed.join(', ')} • Tokens: {msg.tokenCount}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
            
            {loading && (
              <div style={{ textAlign: 'center', padding: '20px' }}>
                <div className="badge prism-gradient">Analyzing...</div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>
          
          <form onSubmit={handleSubmit} style={{ padding: '16px', borderTop: '1px solid var(--border-color)' }}>
            <div style={{ display: 'flex', gap: '12px' }}>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ask about errors, performance, network issues..."
                className="neumorphic-inset"
                style={{ flex: 1 }}
                disabled={loading}
              />
              <button
                type="submit"
                className="neumorphic-button primary"
                disabled={loading || !query.trim()}
              >
                Send
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
