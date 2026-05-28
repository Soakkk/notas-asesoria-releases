const { app, BrowserWindow, Menu } = require('electron');
const path = require('path');

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: '#1a1a1a',
    title: 'notas asesoria',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  // El "Guardar PDF" de las herramientas usa window.open(...) + print().
  // Permitimos esas ventanas y, cuando estén listas, abrimos el diálogo de impresión.
  win.webContents.setWindowOpenHandler(() => {
    return {
      action: 'allow',
      overrideBrowserWindowOptions: {
        width: 720,
        height: 900,
        backgroundColor: '#ffffff',
        autoHideMenuBar: true
      }
    };
  });

  win.loadFile('shell.html');
}

// Menú mínimo: sin barra de menús visible, pero conservando atajos de edición
// (copiar/pegar/seleccionar) y recargar, que Windows necesita en los campos.
Menu.setApplicationMenu(
  Menu.buildFromTemplate([
    {
      label: 'Editar',
      role: 'editMenu'
    },
    {
      label: 'Ver',
      submenu: [
        { role: 'reload', label: 'Recargar' },
        { role: 'resetZoom', label: 'Tamaño normal' },
        { role: 'zoomIn', label: 'Aumentar' },
        { role: 'zoomOut', label: 'Reducir' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: 'Pantalla completa' }
      ]
    }
  ])
);

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
