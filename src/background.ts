/**
 * Background Service Worker
 * Handles storage sync and optional permission management
 */

// Initialize extension
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('DevAssist installed');
    
    // Initialize default settings
    chrome.storage.local.set({
      settings: {
        theme: 'auto',
        uiVariant: 'neumorphic',
        primaryColor: '#000000',
        sendSensitive: false,
        maxTokens: 100000,
        autoIncludeContexts: false,
        aggressiveSummarization: false
      },
      conversations: []
    });
  } else if (details.reason === 'update') {
    console.log('DevAssist updated to version', chrome.runtime.getManifest().version);
  }
});

// Handle messages from DevTools panel
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'REQUEST_PERMISSION') {
    handlePermissionRequest(message.permissions, message.origins)
      .then(granted => sendResponse({ granted }))
      .catch(error => sendResponse({ granted: false, error: error.message }));
    return true; // Will respond asynchronously
  }
  
  if (message.type === 'EXECUTE_SCRIPT') {
    executeScriptInTab(message.tabId, message.code)
      .then(result => sendResponse({ success: true, result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
});

/**
 * Request additional permissions from the user
 */
async function handlePermissionRequest(
  permissions: string[] = [],
  origins: string[] = []
): Promise<boolean> {
  return new Promise((resolve) => {
    chrome.permissions.request({ permissions, origins }, (granted) => {
      resolve(granted);
    });
  });
}

/**
 * Execute script in the inspected tab
 */
async function executeScriptInTab(tabId: number, code: string): Promise<any> {
  const results = await chrome.scripting.executeScript({
    target: { tabId },
    func: new Function(code) as () => any
  });
  
  return results[0]?.result;
}

// Keep service worker alive
let keepAliveInterval: any = null;

function keepAlive() {
  if (keepAliveInterval === null) {
    keepAliveInterval = setInterval(() => {
      chrome.runtime.getPlatformInfo(() => {
        // Simple ping to keep worker alive
      });
    }, 20000);
  }
}

keepAlive();
