const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Application Control
  openApp: (appName, args) => ipcRenderer.invoke('open-app', appName, args),
  closeApp: (appName) => ipcRenderer.invoke('close-app', appName),
  
  // System Operations
  openUrl: (url, browser) => ipcRenderer.invoke('open-url', url, browser),
  executeCommand: (command) => ipcRenderer.invoke('execute-command', command),
  
  // Text-to-Speech
  speak: (text, options) => ipcRenderer.invoke('speak', text, options),
  
  // File System
  listFiles: (directory) => ipcRenderer.invoke('list-files', directory),
  readFile: (filepath) => ipcRenderer.invoke('read-file', filepath),
  writeFile: (filepath, content) => ipcRenderer.invoke('write-file', filepath, content),
  deleteFile: (filepath) => ipcRenderer.invoke('delete-file', filepath),
  createFolder: (folderPath) => ipcRenderer.invoke('create-folder', folderPath),
  
  // System Info
  getSystemInfo: () => ipcRenderer.invoke('get-system-info'),
  getRunningProcesses: () => ipcRenderer.invoke('get-running-processes'),
  
  // Power Management
  shutdown: () => ipcRenderer.invoke('shutdown'),
  restart: () => ipcRenderer.invoke('restart'),
  sleep: () => ipcRenderer.invoke('sleep'),
  
  // Volume Control
  setVolume: (level) => ipcRenderer.invoke('set-volume', level),
  mute: () => ipcRenderer.invoke('mute'),
  
  // Storage
  storage: {
    get: (key) => ipcRenderer.invoke('storage-get', key),
    set: (key, value) => ipcRenderer.invoke('storage-set', key, value),
    delete: (key) => ipcRenderer.invoke('storage-delete', key)
  }
});