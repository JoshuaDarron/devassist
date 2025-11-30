# DevAssist - AI DevTools Assistant

DevAssist is a production-ready Chromium DevTools extension that acts as an MCP-style orchestrator to help developers debug by collecting relevant DevTools contexts and using the browser's built-in AI APIs to produce actionable insights.

## Features

- **AI-Powered Debugging**: Uses Chrome's built-in AI APIs to analyze DevTools data
- **Context-Aware**: Automatically selects relevant data from Console, Network, Elements, Sources, Performance, and Application panels
- **Smart Orchestration**: Intelligently manages context size and token limits
- **Neumorphic + Prism UI**: Beautiful, theme-adaptive interface using Cirus UI
- **Privacy-First**: Automatically sanitizes sensitive data (API keys, tokens, passwords)
- **Conversation History**: Maintains context across queries
- **Actionable Outputs**: Provides code fixes, network replay instructions, and performance recommendations

## Requirements

- **Chromium-based browser**: Chrome, Chromium, or Edge (version 122+)
- **Chrome AI Features**: Must enable experimental AI flags

## Installation

### 1. Enable Chrome AI Features

DevAssist requires Chrome's experimental AI features to be enabled:

1. Open Chrome Canary or Chrome Dev (version 122+)
2. Navigate to `chrome://flags`
3. Enable the following flags:
   - `#optimization-guide-on-device-model` - Set to **Enabled**
   - `#prompt-api-for-gemini-nano` - Set to **Enabled**
4. Restart Chrome
5. The AI model will download in the background (this may take a few minutes)

### 2. Build the Extension

```bash
# Clone the repository
cd devassist

# Install dependencies
npm install

# Build the extension
npm run build
```

This will create a `dist` folder with the compiled extension.

### 3. Load the Extension in Chrome

1. Open Chrome and navigate to `chrome://extensions`
2. Enable **Developer mode** (toggle in top-right)
3. Click **Load unpacked**
4. Select the `dist` folder from this project
5. DevAssist will now appear in your extensions

### 4. Use DevAssist

1. Navigate to any website
2. Open Chrome DevTools (F12 or Cmd+Option+I)
3. Look for the **DevAssist** panel in the DevTools tabs
4. If it's not visible, you may need to click the `>>` icon and select DevAssist
5. Optionally, you can pin it to the bottom drawer for easier access

## Usage

### Quick Actions

DevAssist provides several quick action buttons:

- **Ask**: General analysis of the current page
- **Show Errors**: Focuses on console errors and warnings
- **Network Issues**: Analyzes failed network requests
- **Performance**: Analyzes page performance metrics
- **Clear**: Clears conversation history

### Context Selection

You can manually select which DevTools contexts to include:

- **Console**: Logs, errors, warnings, stack traces
- **Network**: Request/response data, HAR entries, failed requests
- **Elements**: Selected element, computed styles, CSS rules
- **Performance**: Timing metrics, long tasks, memory usage

If no contexts are explicitly selected, DevAssist will automatically choose based on your query.

### Example Queries

**Debugging Errors:**
```
Why is my login POST returning 500 only on prod?
```

DevAssist will collect network requests and console logs, identify the failing request, and suggest potential fixes.

**CSS Issues:**
```
Why is this button invisible in Safari?
```

DevAssist will analyze the selected element's computed styles, CSS rules, and provide specificity conflict information.

**Performance Analysis:**
```
Profile this page - why is frame rate dropping?
```

DevAssist will analyze performance traces, identify long tasks, and provide optimization recommendations.

### Actions

DevAssist can generate actionable outputs:

- **Code Patches**: Side-by-side diffs with application options
- **Network Replay**: HAR export and replay instructions
- **Test Cases**: Generated test snippets
- **Performance Advice**: Structured recommendations with estimated impact

## Settings

Access settings via the Settings button in the top bar:

- **Send Sensitive Data**: Enable to include cookies, localStorage, and auth tokens (disabled by default)
- **Auto-Include Contexts**: Automatically include all relevant contexts without confirmation
- **Aggressive Summarization**: Use summarization more aggressively to fit within token limits
- **Max Tokens**: Adjust the maximum context size (10K - 200K tokens)

## Development

### Project Structure

```
devassist/
├── manifest.json           # Extension manifest
├── src/
│   ├── devtools.ts        # DevTools bootstrap
│   ├── background.ts      # Service worker
│   ├── orchestrator.ts    # Core MCP orchestrator
│   ├── adapters/
│   │   └── ai.ts         # Chrome AI API wrapper
│   ├── collectors/
│   │   ├── types.ts      # Type definitions
│   │   ├── console.ts    # Console collector
│   │   ├── network.ts    # Network collector
│   │   └── elements.ts   # Elements collector
│   ├── panel/
│   │   ├── Panel.tsx     # Main UI component
│   │   └── index.tsx     # Entry point
│   └── styles/
│       └── cirus-ui.css  # Neumorphic + Prism styles
├── package.json
├── tsconfig.json
├── webpack.config.js
└── jest.config.js
```

### Build Commands

```bash
# Development build with watch mode
npm run dev

# Production build
npm run build

# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Type checking
npm run type-check

# Linting
npm run lint
```

### Running Tests

```bash
# Run all tests
npm test

# Run with coverage
npm test -- --coverage

# Run specific test file
npm test orchestrator.test.ts
```

## Testing Scenarios

### Manual QA Checklist

- [ ] Panel loads and displays in DevTools
- [ ] Quick actions trigger appropriate queries
- [ ] Context selection toggles work
- [ ] AI status warning appears when AI is unavailable
- [ ] Theme switching works (light/dark/auto)
- [ ] Settings persist across sessions
- [ ] Conversation history is saved and loaded
- [ ] Markdown rendering works with code blocks
- [ ] Copy buttons work on code blocks
- [ ] Error messages are sanitized
- [ ] Sensitive data (tokens, API keys) is redacted

### Demo Script

To demonstrate DevAssist with a realistic scenario:

1. **Create a test HTML page with errors:**

```html
<!DOCTYPE html>
<html>
<head>
  <title>DevAssist Demo</title>
  <style>
    .hidden-button {
      display: none;
      z-index: -1;
    }
  </style>
</head>
<body>
  <button class="hidden-button">Click Me</button>
  <script>
    // Cause a console error
    console.error('Failed to load user data');
    
    // Cause a network error
    fetch('/api/users')
      .then(res => {
        if (!res.ok) throw new Error('Server returned ' + res.status);
        return res.json();
      })
      .catch(err => console.error('Network error:', err));
    
    // Cause a null pointer exception
    setTimeout(() => {
      const data = null;
      console.log(data.value); // This will throw
    }, 1000);
  </script>
</body>
</html>
```

2. **Open DevTools and navigate to DevAssist panel**

3. **Try these queries:**
   - "What errors do I have?" → Should identify all console errors
   - "Why is the Click Me button not visible?" → Should analyze CSS display:none issue
   - "Analyze the failed network request" → Should show /api/users 404 error

4. **Verify the responses include:**
   - Markdown-formatted analysis
   - Code suggestions
   - Actionable recommendations
   - Token count and contexts used

## Troubleshooting

### AI Features Not Available

If you see "AI Unavailable" badge:

1. Ensure you're using Chrome Canary 122+ or Chrome Dev
2. Check that flags are enabled: `chrome://flags`
3. Verify the model has downloaded: `chrome://components` (look for "Optimization Guide On Device Model")
4. Restart Chrome completely

### Panel Not Showing

1. Check Extensions page: `chrome://extensions` - ensure DevAssist is enabled
2. Refresh DevTools (close and reopen)
3. Check for console errors in the DevTools console (yes, DevTools debugging DevTools!)

### Contexts Not Collecting

1. Ensure the page has fully loaded
2. Check that listeners were injected (check console for "Console listener injected")
3. Try refreshing the inspected page

### Build Errors

```bash
# Clean install
rm -rf node_modules dist
npm install
npm run build
```

## Architecture

### Token Management Strategy

DevAssist implements a sophisticated token management system:

1. **Estimation**: Estimates tokens before sending (≈4 chars per token)
2. **Relevance Scoring**: Ranks data by relevance (errors > warnings > info)
3. **Prioritization**: Sends most relevant data first
4. **Chunking**: Splits large datasets when necessary
5. **Summarization**: Uses Chrome Summarizer API as last resort

### Security & Privacy

- **Automatic Sanitization**: Removes API keys, tokens, passwords, JWTs
- **Header Filtering**: Redacts Authorization, Cookie, and auth headers
- **Opt-in Sensitive Data**: Application storage requires explicit consent
- **No External Services**: All processing happens locally using Chrome's on-device AI

### Performance Optimizations

- **Lazy Collection**: Only collects data when needed
- **Incremental Updates**: Listeners store data incrementally
- **Efficient Serialization**: Minimal formatting overhead
- **Smart Caching**: Reuses collected data within same query session

## Contributing

Contributions are welcome! Please follow these guidelines:

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Write tests for new functionality
4. Ensure all tests pass: `npm test`
5. Follow TypeScript and ESLint conventions
6. Submit a pull request

## License

MIT License - see LICENSE file for details

## Acknowledgments

- Built with Chrome's experimental AI APIs
- UI inspired by Neumorphism and Glassmorphism design trends
- MCP (Model Context Protocol) orchestration pattern

## Support

For issues, questions, or feature requests:

1. Check existing issues on GitHub
2. Create a new issue with:
   - Chrome version
   - DevAssist version
   - Steps to reproduce
   - Expected vs actual behavior

---

**Note**: This extension uses experimental Chrome AI features that may change or be removed in future versions. Always keep your Chrome Canary/Dev updated.
