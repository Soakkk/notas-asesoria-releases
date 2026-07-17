const { contextBridge, ipcRenderer } = require('electron');

// API mínima y segura expuesta al shell (frame principal).
// El shell lee la tarjeta del iframe activo y delega la exportación al proceso principal,
// que usa la captura nativa de Chromium (imagen idéntica a la vista previa).
contextBridge.exposeInMainWorld('exportAPI', {
  run: (payload) => ipcRenderer.invoke('aviso-export', payload),
  saveJSON: (defaultName, content) => ipcRenderer.invoke('aviso-save-json', { defaultName, content }),
  openJSON: () => ipcRenderer.invoke('aviso-open-json'),
  version: () => ipcRenderer.invoke('app-version'),
  checkUpdates: () => ipcRenderer.invoke('check-for-updates'),
  onUpdateStatus: (callback) => ipcRenderer.on('update-status', (_event, data) => callback(data))
});
