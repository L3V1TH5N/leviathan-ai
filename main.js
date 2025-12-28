const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { exec, spawn } = require('child_process');
const fs = require('fs');
const os = require('os');

const storageFile = path.join(app.getPath('userData'), 'leviathan-storage.json');

function getStorage() {
  try {
    if (fs.existsSync(storageFile)) {
      const data = fs.readFileSync(storageFile, 'utf8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Error reading storage:', error);
  }
  return {};
}

function saveStorage(data) {
  try {
    fs.writeFileSync(storageFile, JSON.stringify(data, null, 2));
    return true;
  } catch (error) {
    console.error('Error saving storage:', error);
    return false;
  }
}

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      enableRemoteModule: false
    },
    backgroundColor: '#0f0f23',
    autoHideMenuBar: true,
    icon: path.join(__dirname, 'icon.png')
  });

  mainWindow.loadFile('index.html');
  
  // Uncomment for debugging
  // mainWindow.webContents.openDevTools();
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

// ==================== STORAGE ====================
ipcMain.handle('storage-get', async (event, key) => {
  try {
    const storage = getStorage();
    return { success: true, value: storage[key] };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('storage-set', async (event, key, value) => {
  try {
    const storage = getStorage();
    storage[key] = value;
    saveStorage(storage);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('storage-delete', async (event, key) => {
  try {
    const storage = getStorage();
    delete storage[key];
    saveStorage(storage);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// ==================== TEXT-TO-SPEECH ====================
ipcMain.handle('speak', async (event, text, options = {}) => {
  return new Promise((resolve) => {
    const rate = options.rate || 1;
    const volume = options.volume || 100;
    
    // PowerShell command for Windows TTS
    const psCommand = `
      Add-Type -AssemblyName System.Speech;
      $synth = New-Object System.Speech.Synthesis.SpeechSynthesizer;
      $synth.Rate = ${rate};
      $synth.Volume = ${volume};
      $synth.Speak('${text.replace(/'/g, "''")}');
    `;
    
    exec(`powershell -Command "${psCommand}"`, (error) => {
      if (error) {
        console.error('TTS Error:', error);
        resolve({ success: false, error: error.message });
      } else {
        resolve({ success: true });
      }
    });
  });
});

// ==================== APPLICATION CONTROL ====================
ipcMain.handle('open-app', async (event, appName, args = '') => {
  const apps = {
    // Browsers
    chrome: 'start chrome',
    edge: 'start msedge',
    firefox: 'start firefox',
    brave: 'start brave',
    opera: 'start opera',
    
    // Productivity
    notepad: 'start notepad',
    wordpad: 'start write',
    calculator: 'start calc',
    paint: 'start mspaint',
    word: 'start winword',
    excel: 'start excel',
    powerpoint: 'start powerpnt',
    onenote: 'start onenote',
    
    // System
    explorer: 'start explorer',
    cmd: 'start cmd',
    powershell: 'start powershell',
    taskmgr: 'start taskmgr',
    taskmanager: 'start taskmgr',
    settings: 'start ms-settings:',
    controlpanel: 'start control',
    
    // Media
    spotify: 'start spotify',
    vlc: 'start vlc',
    mediaplayer: 'start wmplayer',
    
    // Communication
    discord: 'start discord',
    teams: 'start teams',
    zoom: 'start zoom',
    skype: 'start skype',
    slack: 'start slack',
    
    // Development
    vscode: 'start code',
    visualstudio: 'start devenv',
    notepadplusplus: 'start notepad++',
    sublimetext: 'start sublime_text',
    atom: 'start atom',
    
    // Others
    steam: 'start steam',
    epicgames: 'start com.epicgames.launcher',
    blender: 'start blender',
    photoshop: 'start photoshop',
    obs: 'start obs64'
  };
  
  let command = apps[appName.toLowerCase()];
  
  if (command && args) {
    command += ` ${args}`;
  }
  
  if (command) {
    return new Promise((resolve) => {
      exec(command, (error) => {
        if (error) {
          resolve({ success: false, error: error.message, app: appName });
        } else {
          resolve({ success: true, app: appName });
        }
      });
    });
  }
  
  // Try to launch as generic executable
  return new Promise((resolve) => {
    exec(`start ${appName}`, (error) => {
      resolve({ 
        success: !error, 
        app: appName,
        error: error ? error.message : null
      });
    });
  });
});

ipcMain.handle('close-app', async (event, appName) => {
  const processNames = {
    chrome: 'chrome.exe',
    edge: 'msedge.exe',
    firefox: 'firefox.exe',
    brave: 'brave.exe',
    notepad: 'notepad.exe',
    wordpad: 'wordpad.exe',
    calculator: 'CalculatorApp.exe',
    paint: 'mspaint.exe',
    word: 'WINWORD.EXE',
    excel: 'EXCEL.EXE',
    powerpoint: 'POWERPNT.EXE',
    spotify: 'Spotify.exe',
    discord: 'Discord.exe',
    vscode: 'Code.exe',
    cmd: 'cmd.exe',
    powershell: 'powershell.exe',
    explorer: 'explorer.exe',
    taskmgr: 'Taskmgr.exe'
  };
  
  const processName = processNames[appName.toLowerCase()] || `${appName}.exe`;
  const command = `taskkill /IM ${processName} /F`;
  
  return new Promise((resolve) => {
    exec(command, (error) => {
      resolve({ success: !error, app: appName });
    });
  });
});

// ==================== SYSTEM OPERATIONS ====================
ipcMain.handle('open-url', async (event, url, browser = 'chrome') => {
  const command = `start ${browser} "${url}"`;
  
  return new Promise((resolve) => {
    exec(command, (error) => {
      resolve({ 
        success: !error, 
        url,
        error: error ? error.message : null
      });
    });
  });
});

ipcMain.handle('execute-command', async (event, command) => {
  return new Promise((resolve) => {
    exec(command, { timeout: 30000 }, (error, stdout, stderr) => {
      resolve({ 
        success: !error, 
        output: stdout, 
        stderr,
        error: error ? error.message : null
      });
    });
  });
});

// ==================== FILE SYSTEM OPERATIONS ====================
ipcMain.handle('list-files', async (event, directory) => {
  try {
    const files = fs.readdirSync(directory);
    return { success: true, files };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('read-file', async (event, filepath) => {
  try {
    const content = fs.readFileSync(filepath, 'utf8');
    return { success: true, content };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('write-file', async (event, filepath, content) => {
  try {
    fs.writeFileSync(filepath, content, 'utf8');
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('delete-file', async (event, filepath) => {
  try {
    fs.unlinkSync(filepath);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('create-folder', async (event, folderPath) => {
  try {
    fs.mkdirSync(folderPath, { recursive: true });
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// ==================== SYSTEM INFO ====================
ipcMain.handle('get-system-info', async () => {
  return {
    platform: process.platform,
    arch: process.arch,
    version: process.version,
    electron: process.versions.electron,
    hostname: os.hostname(),
    totalMemory: os.totalmem(),
    freeMemory: os.freemem(),
    cpus: os.cpus().length,
    uptime: os.uptime()
  };
});

ipcMain.handle('get-running-processes', async () => {
  return new Promise((resolve) => {
    exec('tasklist', (error, stdout) => {
      if (error) {
        resolve({ success: false, error: error.message });
      } else {
        const processes = stdout.split('\n')
          .slice(3)
          .map(line => line.trim())
          .filter(line => line);
        resolve({ success: true, processes });
      }
    });
  });
});

// ==================== POWER MANAGEMENT ====================
ipcMain.handle('shutdown', async () => {
  return new Promise((resolve) => {
    exec('shutdown /s /t 0', (error) => {
      resolve({ success: !error });
    });
  });
});

ipcMain.handle('restart', async () => {
  return new Promise((resolve) => {
    exec('shutdown /r /t 0', (error) => {
      resolve({ success: !error });
    });
  });
});

ipcMain.handle('sleep', async () => {
  return new Promise((resolve) => {
    exec('rundll32.exe powrprof.dll,SetSuspendState 0,1,0', (error) => {
      resolve({ success: !error });
    });
  });
});

// ==================== VOLUME CONTROL ====================
ipcMain.handle('set-volume', async (event, level) => {
  return new Promise((resolve) => {
    const psCommand = `
      $obj = New-Object -ComObject WScript.Shell;
      1..50 | ForEach-Object { $obj.SendKeys([char]174) };
      1..${Math.round(level / 2)} | ForEach-Object { $obj.SendKeys([char]175) };
    `;
    exec(`powershell -Command "${psCommand}"`, (error) => {
      resolve({ success: !error });
    });
  });
});

ipcMain.handle('mute', async () => {
  return new Promise((resolve) => {
    exec('powershell -Command "(New-Object -ComObject WScript.Shell).SendKeys([char]173)"', (error) => {
      resolve({ success: !error });
    });
  });
});