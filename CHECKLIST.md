# DevAssist Development Checklist

## Pre-Installation

- [ ] Node.js 16+ installed
- [ ] Chrome Canary or Chrome Dev 122+ installed
- [ ] Chrome AI flags enabled:
  - [ ] `chrome://flags/#optimization-guide-on-device-model`
  - [ ] `chrome://flags/#prompt-api-for-gemini-nano`
- [ ] Chrome restarted after enabling flags
- [ ] AI model downloaded (check `chrome://components`)

## Build & Installation

- [ ] Dependencies installed: `npm install`
- [ ] Build completes without errors: `npm run build`
- [ ] `dist` folder created with all files
- [ ] Extension loads in Chrome without errors
- [ ] DevTools panel appears in DevTools

## Core Functionality

### Panel Loading
- [ ] Panel appears in DevTools tabs
- [ ] Panel can be docked to bottom drawer
- [ ] Theme applies correctly (light/dark/auto)
- [ ] Primary color adapts to browser theme
- [ ] AI status indicator shows correctly

### Query Processing
- [ ] Can submit queries via input field
- [ ] Can submit with Enter key
- [ ] Quick action buttons work
- [ ] Loading indicator appears during processing
- [ ] Responses render in Markdown
- [ ] Code blocks have syntax highlighting
- [ ] Copy buttons work on code blocks

### Context Selection
- [ ] Manual context toggles work
- [ ] Auto-context selection based on query
- [ ] Context preview shows selected data
- [ ] Token count displays accurately
- [ ] Multiple contexts can be selected

### AI Integration
- [ ] Language model creates successfully
- [ ] Summarizer creates successfully
- [ ] Queries return valid responses
- [ ] Stub responses work when AI unavailable
- [ ] Actions are parsed from responses
- [ ] Error handling for AI failures

## Collectors

### Console Collector
- [ ] Collects console logs
- [ ] Captures errors with stack traces
- [ ] Captures warnings
- [ ] Limits to maxEntries
- [ ] Filters debug logs when configured
- [ ] Sanitizes sensitive data
- [ ] Preview shows accurate summary

### Network Collector
- [ ] Collects network requests
- [ ] Captures request/response headers
- [ ] Captures request/response bodies
- [ ] Prioritizes failed requests
- [ ] Limits body size
- [ ] Sanitizes auth headers
- [ ] Generates HAR format

### Elements Collector
- [ ] Collects selected element info
- [ ] Captures outerHTML
- [ ] Captures computed styles
- [ ] Captures applied CSS rules
- [ ] Captures bounding box
- [ ] Handles no selection gracefully

## Data Sanitization

- [ ] API keys are redacted
- [ ] Passwords are redacted
- [ ] Tokens are redacted
- [ ] JWTs are redacted
- [ ] Authorization headers redacted
- [ ] Cookie headers redacted
- [ ] Sensitive localStorage keys protected

## Settings

- [ ] Settings panel opens/closes
- [ ] Send Sensitive Data toggle works
- [ ] Auto-Include Contexts toggle works
- [ ] Aggressive Summarization toggle works
- [ ] Max Tokens slider works
- [ ] Settings persist across sessions
- [ ] Settings apply to orchestrator

## Conversation History

- [ ] Messages save to storage
- [ ] Messages load on panel open
- [ ] Clear button clears history
- [ ] History includes user and assistant messages
- [ ] Timestamps recorded
- [ ] Context used is tracked

## Token Management

- [ ] Token estimation is reasonably accurate
- [ ] Stays within max token limit
- [ ] Chunking activates when over limit
- [ ] Summarization applies when needed
- [ ] Relevance scoring prioritizes important data
- [ ] Large contexts are reduced appropriately

## UI/UX

### Neumorphic Styling
- [ ] Cards have neumorphic shadows
- [ ] Buttons have neumorphic effect
- [ ] Inputs have inset style
- [ ] Hover states work
- [ ] Active states work
- [ ] Prism gradient animates

### Responsiveness
- [ ] Layout works at different DevTools sizes
- [ ] Panels scroll when content overflows
- [ ] Messages auto-scroll to bottom
- [ ] Text wraps appropriately
- [ ] Code blocks are scrollable

### Accessibility
- [ ] Keyboard navigation works
- [ ] Focus states are visible
- [ ] Color contrast is adequate
- [ ] Toggle switches are accessible
- [ ] Buttons have hover states

## Error Handling

- [ ] Graceful fallback when AI unavailable
- [ ] Error messages are user-friendly
- [ ] Network failures handled
- [ ] Collection failures handled
- [ ] JSON parse errors handled
- [ ] No uncaught exceptions

## Testing

### Unit Tests
- [ ] All unit tests pass: `npm test`
- [ ] Orchestrator tests pass
- [ ] Collector tests pass
- [ ] AI adapter tests pass
- [ ] Coverage > 70%

### Integration Tests
- [ ] E2E scenarios work
- [ ] Console + Network collection
- [ ] Elements + Sources collection
- [ ] Multi-context queries

### Manual Testing
- [ ] Test with demo.html page
- [ ] Test "What errors do I have?"
- [ ] Test "Why is button hidden?"
- [ ] Test "Analyze network failures"
- [ ] Test "Profile performance"

## Security & Privacy

- [ ] No sensitive data in logs
- [ ] Permissions are minimal
- [ ] Host permission requested only when needed
- [ ] User confirmation for page modifications
- [ ] Consent modal for sensitive data
- [ ] No external network calls

## Performance

- [ ] Panel loads quickly (<1s)
- [ ] Queries process in reasonable time (<5s)
- [ ] No memory leaks in long sessions
- [ ] Listeners don't impact page performance
- [ ] UI remains responsive during processing

## Browser Compatibility

- [ ] Works in Chrome Canary 122+
- [ ] Works in Chrome Dev 122+
- [ ] Works in Chromium 122+
- [ ] Works in Edge (Chromium) 122+

## Documentation

- [ ] README is complete
- [ ] Installation instructions clear
- [ ] Usage examples provided
- [ ] Troubleshooting section helpful
- [ ] Demo page works
- [ ] Code is commented
- [ ] API documentation exists

## Demo Scenarios

### Scenario 1: Console Errors
1. Load demo.html
2. Open DevAssist
3. Click "Trigger Console Error"
4. Ask: "What errors do I have?"
5. Verify: Shows console error with context
6. Verify: Suggests potential fixes

### Scenario 2: Network Failures
1. Load demo.html
2. Wait for automatic network errors
3. Ask: "Why is my API request failing?"
4. Verify: Shows 404 error details
5. Verify: Shows request/response
6. Verify: Suggests fixes or alternatives

### Scenario 3: CSS Issues
1. Load demo.html
2. Select the "Hidden Button" in Elements panel
3. Ask: "Why is this button not visible?"
4. Verify: Shows display:none issue
5. Verify: Shows CSS rules applied
6. Verify: Suggests z-index or display fix

### Scenario 4: Performance
1. Load demo.html
2. Click "Slow Operation"
3. Ask: "Analyze page performance"
4. Verify: Shows long task
5. Verify: Shows timing metrics
6. Verify: Suggests optimizations

### Scenario 5: Multiple Errors
1. Load demo.html
2. Click "Multiple Errors"
3. Ask: "Summarize all issues"
4. Verify: Lists all errors
5. Verify: Prioritizes by severity
6. Verify: Provides comprehensive analysis

## Known Issues & Limitations

- [ ] Documented: AI features require Chrome Canary/Dev
- [ ] Documented: Model download time
- [ ] Documented: Token limits
- [ ] Documented: CORS restrictions on stylesheets
- [ ] Documented: Service worker limitations

## Release Checklist

- [ ] Version number updated
- [ ] CHANGELOG created
- [ ] All tests passing
- [ ] No console errors
- [ ] README updated
- [ ] Demo page tested
- [ ] Icons created
- [ ] Manifest validated
- [ ] Build optimized
- [ ] Source maps removed (production)

## Post-Release

- [ ] Monitor user feedback
- [ ] Track error rates
- [ ] Gather performance metrics
- [ ] Plan next iteration
- [ ] Update documentation as needed
