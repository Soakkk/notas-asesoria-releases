const { app, BrowserWindow, Menu, ipcMain, clipboard, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { autoUpdater } = require('electron-updater');

let mainWin = null;
let updaterReady = false;

function sendUpdateStatus(state, detail) {
  if (mainWin && !mainWin.isDestroyed()) {
    mainWin.webContents.send('update-status', Object.assign({ state: state }, detail || {}));
  }
}

// ── Auto-actualización (solo en la app instalada) ──
// Comprueba GitHub Releases al arrancar; si hay versión nueva la descarga sola
// y, al terminar, ofrece reiniciar para instalarla.
function setupAutoUpdate() {
  if (!app.isPackaged) return;
  try {
    autoUpdater.autoDownload = true;
    updaterReady = true;
    autoUpdater.on('checking-for-update', () => sendUpdateStatus('checking'));
    autoUpdater.on('update-available', (info) => sendUpdateStatus('available', { version: info.version }));
    autoUpdater.on('update-not-available', () => sendUpdateStatus('current'));
    autoUpdater.on('download-progress', (p) => sendUpdateStatus('progress', { percent: Math.round(p.percent || 0) }));
    // Si elige "Más tarde", la actualización se instala al cerrar la app (sin bloqueos de archivos).
    autoUpdater.autoInstallOnAppQuit = true;
    autoUpdater.on('update-downloaded', (info) => {
      sendUpdateStatus('downloaded', { version: info.version });
      const r = dialog.showMessageBoxSync(mainWin, {
        type: 'info',
        buttons: ['Reiniciar e instalar', 'Más tarde'],
        defaultId: 0,
        cancelId: 1,
        title: 'Actualización disponible',
        message: 'Hay una nueva versión de notas asesoria (' + info.version + ').',
        detail: 'Se cerrará un momento y volverá a abrirse ya actualizada.'
      });
      if (r === 0) {
        // Cerrar TODO limpiamente para que Windows no vea el programa "abierto" al instalar.
        app.removeAllListeners('window-all-closed');
        BrowserWindow.getAllWindows().forEach(function (w) { try { w.destroy(); } catch (e) {} });
        // Instalación silenciosa: cierra el proceso, reemplaza los archivos y reabre la app.
        setImmediate(function () { autoUpdater.quitAndInstall(true, true); });
      }
    });
    autoUpdater.on('error', (e) => { console.log('[updater] ' + e); sendUpdateStatus('error'); });
    autoUpdater.checkForUpdates();
    // Reintenta cada 3 horas, por si deja la app abierta mucho tiempo.
    setInterval(function () {
      autoUpdater.checkForUpdates().catch(function () {});
    }, 3 * 60 * 60 * 1000);
  } catch (e) { console.log('[updater init] ' + e); }
}

ipcMain.handle('check-for-updates', async () => {
  if (!app.isPackaged) return { ok: false, error: 'Disponible solo en la aplicación instalada' };
  try {
    sendUpdateStatus('checking');
    if (!updaterReady) setupAutoUpdate();
    else await autoUpdater.checkForUpdates();
    return { ok: true };
  } catch (e) {
    sendUpdateStatus('error');
    return { ok: false, error: String(e && e.message ? e.message : e) };
  }
});

function createWindow() {
  mainWin = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: '#eef2f5',
    title: 'Notas Asesoría',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  mainWin.loadFile('shell.html');
}

// ── Construcción del HTML autocontenido de la tarjeta para el render nativo ──
function buildCardDocument(cardHtml, css, scale) {
  return '<!DOCTYPE html><html><head><meta charset="utf-8"><style>' +
    '*{box-sizing:border-box;}' +
    'html,body{margin:0;padding:0;background:#ffffff;overflow:hidden;}' +
    // Ocultar las barras de scroll para que no aparezcan en la captura (Windows).
    '::-webkit-scrollbar{width:0 !important;height:0 !important;display:none !important;}' +
    css +
    // Aplanar la tarjeta para la captura (sin bordes/sombra/radio que dejen márgenes raros)
    '#preview-card{border-radius:0 !important;border:none !important;box-shadow:none !important;margin:0 !important;}' +
    '</style></head><body style="zoom:' + scale + ';">' +
    '<div style="display:inline-block;background:#ffffff;">' + cardHtml + '</div>' +
    '</body></html>';
}

// Renderiza la tarjeta en una ventana oculta, MIDE su tamaño real ya renderizado
// (con el zoom aplicado) y ajusta la ventana exacta a ese tamaño. Así la captura
// nunca recorta, aunque las métricas de fuente difieran entre equipos (p. ej. Windows).
async function renderOffscreen(cardHtml, css, scale) {
  const win = new BrowserWindow({
    show: false,
    width: 800,
    height: 600,
    useContentSize: true,
    webPreferences: { offscreen: true, contextIsolation: true, nodeIntegration: false }
  });
  const tmp = path.join(os.tmpdir(), 'aviso-render-' + Date.now() + '.html');
  fs.writeFileSync(tmp, buildCardDocument(cardHtml, css, scale), 'utf8');
  try {
    await win.loadFile(tmp);
    await win.webContents.executeJavaScript(
      '(document.fonts&&document.fonts.ready)?document.fonts.ready.then(function(){return 0;}):0'
    ).catch(function(){});
    await new Promise(function(r){ setTimeout(r, 200); });
    // Medir el tamaño REAL de la tarjeta tras el render (incluye el zoom).
    const size = await win.webContents.executeJavaScript(
      "(function(){var c=document.getElementById('preview-card');var r=c.getBoundingClientRect();" +
      "return {w:Math.ceil(r.right), h:Math.ceil(r.bottom)};})()"
    );
    win.setContentSize(Math.max(1, size.w), Math.max(1, size.h));
    await new Promise(function(r){ setTimeout(r, 200); });
    return { win: win, w: size.w, h: size.h };
  } catch (e) {
    win.destroy();
    throw e;
  } finally {
    setTimeout(function(){ fs.unlink(tmp, function(){}); }, 4000);
  }
}

// ── Handler de exportación ──
// payload: { mode:'clipboard'|'png'|'jpg'|'pdf', cardHtml, css, width, height, filename }
ipcMain.handle('aviso-export', async (evt, p) => {
  try {
    const mode = p.mode;

    if (mode === 'pdf') {
      // PDF: render a escala natural; printToPDF da texto vectorial nítido.
      const r0 = await renderOffscreen(p.cardHtml, p.css, 1);
      const win = r0.win;
      try {
        const micron = function (px) { return Math.round(px / 96 * 25400); };
        const data = await win.webContents.printToPDF({
          printBackground: true,
          margins: { top: 0, bottom: 0, left: 0, right: 0 },
          pageSize: { width: micron(r0.w), height: micron(r0.h) }
        });
        const r = await dialog.showSaveDialog(mainWin, {
          defaultPath: path.join(app.getPath('documents'), (p.filename || 'aviso') + '.pdf'),
          filters: [{ name: 'PDF', extensions: ['pdf'] }]
        });
        if (r.canceled) return { ok: true, action: 'canceled' };
        fs.writeFileSync(r.filePath, data);
        return { ok: true, action: 'saved', path: r.filePath };
      } finally { win.destroy(); }
    }

    // Imagen (clipboard / png / jpg): render a 3× para máxima nitidez.
    const r0 = await renderOffscreen(p.cardHtml, p.css, 3);
    const win = r0.win;
    try {
      const image = await win.webContents.capturePage();
      if (image.isEmpty()) return { ok: false, error: 'captura vacía' };

      if (mode === 'clipboard') {
        clipboard.writeImage(image);
        const sz = image.getSize();
        return { ok: true, action: 'copied', w: sz.width, h: sz.height };
      }

      const ext = mode === 'jpg' ? 'jpg' : 'png';
      const buf = ext === 'jpg' ? image.toJPEG(95) : image.toPNG();
      const r = await dialog.showSaveDialog(mainWin, {
        defaultPath: path.join(app.getPath('documents'), (p.filename || 'aviso') + '.' + ext),
        filters: [{ name: ext.toUpperCase(), extensions: [ext] }]
      });
      if (r.canceled) return { ok: true, action: 'canceled' };
      fs.writeFileSync(r.filePath, buf);
      return { ok: true, action: 'saved', path: r.filePath };
    } finally { win.destroy(); }
  } catch (e) {
    return { ok: false, error: String(e && e.message ? e.message : e) };
  }
});

// Guardar la copia de seguridad de la configuración como archivo .json.
ipcMain.handle('aviso-save-json', async (evt, p) => {
  try {
    const r = await dialog.showSaveDialog(mainWin, {
      defaultPath: path.join(app.getPath('documents'), (p.defaultName || 'notas-asesoria-config') + '.json'),
      filters: [{ name: 'Copia de seguridad', extensions: ['json'] }]
    });
    if (r.canceled) return { ok: true, action: 'canceled' };
    fs.writeFileSync(r.filePath, p.content, 'utf8');
    return { ok: true, action: 'saved', path: r.filePath };
  } catch (e) {
    return { ok: false, error: String(e && e.message ? e.message : e) };
  }
});

// Versión de la app (el pie del shell la muestra sin tener que tocarla a mano).
ipcMain.handle('app-version', () => app.getVersion());

// Leer un archivo de copia de seguridad .json.
ipcMain.handle('aviso-open-json', async () => {
  try {
    const r = await dialog.showOpenDialog(mainWin, {
      properties: ['openFile'],
      filters: [{ name: 'Copia de seguridad', extensions: ['json'] }]
    });
    if (r.canceled || !r.filePaths.length) return { ok: true, action: 'canceled' };
    const content = fs.readFileSync(r.filePaths[0], 'utf8');
    return { ok: true, action: 'read', content: content };
  } catch (e) {
    return { ok: false, error: String(e && e.message ? e.message : e) };
  }
});

// Menú: sin barra visible, pero conservando atajos de edición y vista.
Menu.setApplicationMenu(Menu.buildFromTemplate([
  { label: 'Editar', role: 'editMenu' },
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
]));

// ── Bloqueo de instancia única ──
// Evita abrir el programa dos veces (o dejar procesos sueltos) que bloqueen los
// archivos e impidan instalar las actualizaciones.
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    // Si intentan abrirlo otra vez, traemos al frente la ventana que ya existe.
    if (mainWin) {
      if (mainWin.isMinimized()) mainWin.restore();
      mainWin.show();
      mainWin.focus();
    }
  });

  app.whenReady().then(() => {
    createWindow();
    setupAutoUpdate();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
