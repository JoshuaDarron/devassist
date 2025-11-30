/**
 * DevTools Bootstrap
 * Registers the DevAssist panel in Chrome DevTools
 */

// Register the DevAssist panel
chrome.devtools.panels.create(
  'Assistant',
  '', // No icon path for now
  'panel.html',
  (panel) => {
    console.log('DevAssist panel created');
    
    // Optional: Handle panel lifecycle
    panel.onShown.addListener((window) => {
      console.log('DevAssist panel shown');
    });
    
    panel.onHidden.addListener(() => {
      console.log('DevAssist panel hidden');
    });
  }
);

// Log DevTools context information
console.log('DevAssist DevTools extension loaded');
console.log('Inspected window:', chrome.devtools.inspectedWindow.tabId);
