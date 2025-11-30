# DevAssist Quick Start Guide

Get up and running with DevAssist in 5 minutes!

## Prerequisites

- Chrome Canary or Chrome Dev (version 122+)
- Node.js 16+ installed

## Step 1: Enable Chrome AI (2 minutes)

1. Open Chrome Canary
2. Go to `chrome://flags`
3. Search for "optimization guide"
4. Enable: **Optimization Guide On Device Model**
5. Search for "prompt api"
6. Enable: **Prompt API for Gemini Nano**
7. Click **Relaunch** button
8. Wait 2-5 minutes for AI model to download

To verify the model downloaded:
- Go to `chrome://components`
- Look for "Optimization Guide On Device Model"
- Status should show "Up to date" with a version number

## Step 2: Build DevAssist (1 minute)

```bash
cd devassist
npm install
npm run build
```

You should see a `dist` folder created.

## Step 3: Install Extension (1 minute)

1. Go to `chrome://extensions`
2. Enable **Developer mode** (top right toggle)
3. Click **Load unpacked**
4. Select the `dist` folder
5. DevAssist should appear in your extensions list

## Step 4: Test It (1 minute)

1. Open the included `demo.html` file in Chrome
2. Press F12 to open DevTools
3. Find the **DevAssist** tab
4. Type: "What errors do I have?"
5. Press Enter

You should see DevAssist analyze the page and respond with error information!

## Troubleshooting

### "AI Unavailable" badge showing?

- Check that you completed Step 1
- Verify the model downloaded at `chrome://components`
- Try restarting Chrome completely
- Wait a few more minutes for download to complete

### Panel not showing?

- Click the `>>` icon in DevTools to see hidden panels
- Select DevAssist from the menu
- Right-click the panel tab and choose "Move to bottom"

### Build fails?

```bash
rm -rf node_modules
npm install
npm run build
```

### Still stuck?

Check the full README.md for detailed troubleshooting.

## Next Steps

Try these queries with the demo page:

1. "Why is the Hidden Button not visible?"
2. "Analyze network failures"
3. "What performance issues do I have?"
4. "Fix the console errors"

Explore the settings panel to customize:
- Token limits
- Summarization behavior
- Sensitive data handling

## Learn More

- Read the full [README.md](README.md) for detailed documentation
- Check [CHECKLIST.md](CHECKLIST.md) for comprehensive testing scenarios
- Review the code in `src/` to understand the architecture

## Quick Reference

**Default Settings:**
- Max Tokens: 100,000
- Send Sensitive Data: OFF
- Auto-Include Contexts: OFF
- Aggressive Summarization: OFF

**Available Contexts:**
- Console (errors, logs, warnings)
- Network (requests, responses, HAR)
- Elements (DOM, CSS, styles)
- Performance (metrics, timing)
- Application (storage - opt-in only)

**Quick Actions:**
- **Ask**: General page analysis
- **Show Errors**: Focus on console errors
- **Network Issues**: Analyze failed requests
- **Performance**: Performance analysis
- **Clear**: Clear conversation

## Tips

1. **Be specific**: "Why is my login POST returning 500?" works better than "Why error?"
2. **Select elements**: Select an element in Elements panel before asking about it
3. **Include context**: Manually select contexts for more comprehensive analysis
4. **Review sanitization**: DevAssist automatically redacts sensitive data
5. **Check tokens**: Watch the token count to stay within limits

Enjoy using DevAssist! 🚀
