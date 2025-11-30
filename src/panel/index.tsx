/**
 * Panel Entry Point
 * Initializes the React application
 */

import React from 'react';
import ReactDOM from 'react-dom/client';
import { Panel } from './Panel';
import { CONSOLE_LISTENER_SCRIPT } from '../collectors/console';
import { NETWORK_LISTENER_SCRIPT } from '../collectors/network';

// Inject listeners into the inspected page
function injectListeners() {
  chrome.devtools.inspectedWindow.eval(CONSOLE_LISTENER_SCRIPT, (result, error) => {
    if (error) {
      console.error('Failed to inject console listener:', error);
    } else {
      console.log('Console listener injected');
    }
  });
  
  chrome.devtools.inspectedWindow.eval(NETWORK_LISTENER_SCRIPT, (result, error) => {
    if (error) {
      console.error('Failed to inject network listener:', error);
    } else {
      console.log('Network listener injected');
    }
  });
}

// Initialize
const root = ReactDOM.createRoot(document.getElementById('root')!);
root.render(
  <React.StrictMode>
    <Panel />
  </React.StrictMode>
);

// Inject listeners when panel loads
injectListeners();

console.log('DevAssist panel loaded');
