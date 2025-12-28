// Advanced Command Processor for Leviathan AI
// This module handles natural language processing and command execution

class CommandProcessor {
  constructor() {
    this.commandHistory = [];
    this.appAliases = {
      // Browser aliases
      'chrome': 'chrome',
      'google chrome': 'chrome',
      'browser': 'chrome',
      'edge': 'edge',
      'microsoft edge': 'edge',
      'firefox': 'firefox',
      
      // Common apps
      'notepad': 'notepad',
      'note pad': 'notepad',
      'text editor': 'notepad',
      'calculator': 'calculator',
      'calc': 'calculator',
      'paint': 'paint',
      'mspaint': 'paint',
      'spotify': 'spotify',
      'music': 'spotify',
      'discord': 'discord',
      'vscode': 'vscode',
      'code': 'vscode',
      'visual studio code': 'vscode',
      'excel': 'excel',
      'word': 'word',
      'explorer': 'explorer',
      'file explorer': 'explorer',
      'cmd': 'cmd',
      'command prompt': 'cmd',
      'terminal': 'cmd'
    };
    
    this.websiteShortcuts = {
      'youtube': 'https://www.youtube.com',
      'google': 'https://www.google.com',
      'facebook': 'https://www.facebook.com',
      'twitter': 'https://www.twitter.com',
      'x': 'https://www.x.com',
      'instagram': 'https://www.instagram.com',
      'github': 'https://www.github.com',
      'reddit': 'https://www.reddit.com',
      'stackoverflow': 'https://stackoverflow.com',
      'linkedin': 'https://www.linkedin.com',
      'netflix': 'https://www.netflix.com',
      'amazon': 'https://www.amazon.com'
    };
  }

  // Parse natural language command
  parseCommand(input) {
    const lower = input.toLowerCase().trim();
    const actions = [];

    // Split by 'and', 'then', 'after that'
    const parts = lower.split(/\s+(?:and|then|after that)\s+/);

    for (const part of parts) {
      const action = this.identifyAction(part);
      if (action) actions.push(action);
    }

    return actions.length > 0 ? actions : [{ type: 'unknown', input }];
  }

  identifyAction(text) {
    text = text.trim();

    // Open application
    if (/^(?:open|launch|start|run|bukas)\s+/.test(text)) {
      const match = text.match(/^(?:open|launch|start|run|bukas)\s+(.+)/);
      if (match) {
        const target = match[1].trim();
        
        // Check if it's a website
        if (this.websiteShortcuts[target]) {
          return { 
            type: 'openUrl', 
            url: this.websiteShortcuts[target],
            name: target 
          };
        }
        
        // Check if it's a URL
        if (target.includes('.') || target.startsWith('http')) {
          let url = target;
          if (!url.startsWith('http')) {
            url = `https://${url}`;
          }
          return { type: 'openUrl', url, name: target };
        }
        
        // It's an application
        const app = this.resolveAppAlias(target);
        return { type: 'openApp', app, name: target };
      }
    }

    // Close application
    if (/^(?:close|quit|exit|kill|sara)\s+/.test(text)) {
      const match = text.match(/^(?:close|quit|exit|kill|sara)\s+(.+)/);
      if (match) {
        const target = match[1].replace(/\ball\b/g, '').trim();
        const app = this.resolveAppAlias(target);
        return { type: 'closeApp', app, name: target };
      }
    }

    // Search query
    if (/^(?:search|google|find|look up|look for)\s+/.test(text)) {
      const match = text.match(/^(?:search|google|find|look up|look for)\s+(.+)/);
      if (match) {
        const query = match[1].replace(/\bfor\b/g, '').trim();
        return { type: 'search', query };
      }
    }

    // Go to website
    if (/^(?:go to|visit|navigate to)\s+/.test(text)) {
      const match = text.match(/^(?:go to|visit|navigate to)\s+(.+)/);
      if (match) {
        let url = match[1].trim();
        
        if (this.websiteShortcuts[url]) {
          url = this.websiteShortcuts[url];
        } else if (!url.startsWith('http')) {
          url = url.includes('.') ? `https://${url}` : `https://www.${url}.com`;
        }
        
        return { type: 'openUrl', url, name: match[1] };
      }
    }

    // Type text
    if (/^(?:type|write|input)\s+/.test(text)) {
      const match = text.match(/^(?:type|write|input)\s+(.+?)(?:\s+in\s+(\w+))?$/);
      if (match) {
        const content = match[1].trim().replace(/^["']|["']$/g, '');
        const app = match[2] ? this.resolveAppAlias(match[2]) : 'notepad';
        return { type: 'typeText', text: content, app };
      }
    }

    // Time/Date
    if (/what time|current time|time is it|what's the time|whats the time|oras/.test(text)) {
      return { type: 'getTime' };
    }

    if (/what date|current date|date is it|what's the date|whats the date|petsa/.test(text)) {
      return { type: 'getDate' };
    }

    // Help
    if (/^(?:help|commands|what can you do|tulong)/.test(text)) {
      return { type: 'help' };
    }

    // Greeting
    if (/^(?:hello|hi|hey|kumusta|good morning|good afternoon|good evening)/.test(text)) {
      return { type: 'greeting' };
    }

    return null;
  }

  resolveAppAlias(input) {
    const lower = input.toLowerCase().trim();
    return this.appAliases[lower] || lower;
  }

  // Execute parsed actions
  async execute(actions, electronAPI) {
    const results = [];
    
    for (const action of actions) {
      try {
        const result = await this.executeAction(action, electronAPI);
        results.push(result);
        
        // Delay between actions for better UX
        if (actions.length > 1) {
          await this.delay(800);
        }
      } catch (error) {
        results.push({ success: false, message: `❌ Error: ${error.message}` });
      }
    }

    return this.formatResults(results);
  }

  async executeAction(action, api) {
    switch (action.type) {
      case 'openApp': {
        const result = await api.openApp(action.app);
        return {
          success: result.success,
          message: result.success 
            ? `✅ Opened ${action.name}` 
            : `❌ Could not open ${action.name}. Make sure it's installed.`
        };
      }

      case 'closeApp': {
        const result = await api.closeApp(action.app);
        return {
          success: result.success,
          message: result.success 
            ? `✅ Closed ${action.name}` 
            : `❌ Could not close ${action.name}. It might not be running.`
        };
      }

      case 'openUrl': {
        const result = await api.openUrl(action.url, 'chrome');
        return {
          success: result.success,
          message: result.success 
            ? `🌐 Opened ${action.name}` 
            : `❌ Could not open URL`
        };
      }

      case 'search': {
        const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(action.query)}`;
        const result = await api.openUrl(searchUrl, 'chrome');
        return {
          success: result.success,
          message: result.success 
            ? `🔍 Searching for: ${action.query}` 
            : `❌ Could not perform search`
        };
      }

      case 'typeText': {
        // First open the app
        await api.openApp(action.app);
        await this.delay(1000);
        
        return {
          success: true,
          message: `📝 Opened ${action.app}. Ready to type: "${action.text}"\n⚠️ Auto-typing requires robotjs. Please type manually.`
        };
      }

      case 'getTime': {
        const now = new Date();
        return {
          success: true,
          message: `🕐 Current time: ${now.toLocaleTimeString()}`
        };
      }

      case 'getDate': {
        const now = new Date();
        return {
          success: true,
          message: `📅 Current date: ${now.toLocaleDateString('en-US', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
          })}`
        };
      }

      case 'greeting': {
        const greetings = [
          '👋 Hello! How can I assist you today?',
          '👋 Hi there! What can I do for you?',
          '👋 Hey! Ready to help!',
          '👋 Kumusta! How can I help?'
        ];
        return {
          success: true,
          message: greetings[Math.floor(Math.random() * greetings.length)]
        };
      }

      case 'help': {
        return {
          success: true,
          message: this.getHelpMessage()
        };
      }

      case 'unknown': {
        return {
          success: false,
          message: `🤔 I didn't quite understand: "${action.input}"\n\nTry commands like:\n• "Open Chrome and search YouTube"\n• "Type hello in Notepad"\n• "What time is it?"\n\nSay "help" for more options!`
        };
      }

      default:
        return { success: false, message: '❌ Unknown command type' };
    }
  }

  formatResults(results) {
    return results.map(r => r.message).join('\n\n');
  }

  getHelpMessage() {
    return `🤖 **LEVIATHAN AI - Command Reference**

📱 **Applications**
• "Open Chrome" - Launch apps
• "Close Notepad" - Close apps
• "Open Calculator and then open Spotify" - Multi-step

🌐 **Web Navigation**
• "Open YouTube" - Visit websites
• "Go to github.com" - Specific URLs
• "Search AI news" - Google search
• "Search for recipes" - Google search

⌨️ **Text Input**
• "Type hello world" - Type in Notepad
• "Type pogi si gav in Notepad" - Type in specific app

🕐 **Information**
• "What time is it?" - Current time
• "What date is it?" - Current date

💡 **Pro Tips:**
• Chain commands: "Open Chrome and search YouTube"
• Natural language: "Find cat videos" = search
• Use "and" or "then" to combine actions
• Speak naturally, I'll understand!

🗣️ **Language Support:** English & Tagalog`;
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Export for use in HTML
if (typeof window !== 'undefined') {
  window.CommandProcessor = CommandProcessor;
}