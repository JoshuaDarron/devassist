/**
 * Elements Collector
 * Collects information about selected DOM elements
 */

import { BaseCollector, ElementInfo, CollectorPreview } from './types';
import { estimateTokenCount } from '../adapters/ai';

export class ElementsCollector implements BaseCollector<ElementInfo | null> {
  readonly id = 'elements';
  readonly name = 'Elements';
  
  async collect(): Promise<ElementInfo | null> {
    const element = await this.getSelectedElement();
    return element;
  }
  
  private async getSelectedElement(): Promise<ElementInfo | null> {
    return new Promise((resolve) => {
      const code = `
        (function() {
          const element = $0; // DevTools selected element
          if (!element) return null;
          
          const computedStyle = window.getComputedStyle(element);
          const rect = element.getBoundingClientRect();
          
          // Generate unique selector
          function getSelector(el) {
            if (el.id) return '#' + el.id;
            if (el.className) {
              const classes = el.className.split(' ').filter(c => c).join('.');
              if (classes) return el.tagName.toLowerCase() + '.' + classes;
            }
            return el.tagName.toLowerCase();
          }
          
          // Get applied CSS rules
          const cssRules = [];
          const sheets = Array.from(document.styleSheets);
          
          for (const sheet of sheets) {
            try {
              const rules = Array.from(sheet.cssRules || []);
              for (const rule of rules) {
                if (rule.selectorText && element.matches(rule.selectorText)) {
                  cssRules.push({
                    selector: rule.selectorText,
                    properties: Object.fromEntries(
                      Array.from(rule.style).map(prop => [prop, rule.style[prop]])
                    ),
                    sourceFile: sheet.href || 'inline',
                    sourceLine: 0
                  });
                }
              }
            } catch (e) {
              // CORS or other issues with stylesheet
            }
          }
          
          return {
            selector: getSelector(element),
            outerHTML: element.outerHTML.substring(0, 5000), // Limit size
            computedStyle: {
              display: computedStyle.display,
              position: computedStyle.position,
              width: computedStyle.width,
              height: computedStyle.height,
              'z-index': computedStyle.zIndex,
              opacity: computedStyle.opacity,
              visibility: computedStyle.visibility,
              overflow: computedStyle.overflow,
              'flex-direction': computedStyle.flexDirection,
              'justify-content': computedStyle.justifyContent,
              'align-items': computedStyle.alignItems
            },
            boundingBox: {
              x: rect.x,
              y: rect.y,
              width: rect.width,
              height: rect.height
            },
            cssRules: cssRules
          };
        })()
      `;
      
      chrome.devtools.inspectedWindow.eval(code, (result, error) => {
        if (error) {
          console.error('Failed to collect element info:', error);
          resolve(null);
        } else {
          resolve(result as ElementInfo || null);
        }
      });
    });
  }
  
  preview(data: ElementInfo | null): CollectorPreview {
    if (!data) {
      return {
        summary: 'No element selected',
        itemCount: 0,
        sizeBytes: 0,
        snippet: ''
      };
    }
    
    const summary = `Element: ${data.selector} (${data.boundingBox.width}x${data.boundingBox.height})`;
    const snippet = data.outerHTML.substring(0, 200) + '...';
    const sizeBytes = new Blob([this.serialize(data)]).size;
    
    return {
      summary,
      itemCount: 1,
      sizeBytes,
      snippet
    };
  }
  
  serialize(data: ElementInfo | null): string {
    if (!data) {
      return '=== ELEMENTS ===\nNo element selected\n';
    }
    
    const output: string[] = [];
    
    output.push('=== ELEMENT INFORMATION ===\n');
    output.push(`Selector: ${data.selector}`);
    output.push(`\nBounding Box:`);
    output.push(`  Position: (${data.boundingBox.x}, ${data.boundingBox.y})`);
    output.push(`  Size: ${data.boundingBox.width}x${data.boundingBox.height}`);
    
    output.push('\nComputed Style:');
    for (const [prop, value] of Object.entries(data.computedStyle)) {
      output.push(`  ${prop}: ${value}`);
    }
    
    output.push('\nApplied CSS Rules:');
    for (const rule of data.cssRules) {
      output.push(`\n  ${rule.selector} (${rule.sourceFile}):`);
      for (const [prop, value] of Object.entries(rule.properties)) {
        if (value) {
          output.push(`    ${prop}: ${value}`);
        }
      }
    }
    
    output.push('\nHTML:');
    output.push(data.outerHTML);
    
    return output.join('\n');
  }
  
  estimateTokens(data: ElementInfo | null): number {
    if (!data) return 0;
    return estimateTokenCount(this.serialize(data));
  }
}
