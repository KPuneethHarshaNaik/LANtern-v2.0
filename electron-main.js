// ═══════════════════════════════════════════════════════════
//  LANtern Desktop — Electron Main Process
// ═══════════════════════════════════════════════════════════

const { app, BrowserWindow, ipcMain, Tray, Menu, shell, nativeImage } = require('electron');
const { fork } = require('child_process');
const path = require('path');
const os = require('os');

let mainWindow = null;
let tray = null;
let serverProcess = null;
let isServerRunning = false;

console.log('[Main] LANtern Electron starting...');
console.log('[Main] __dirname:', __dirname);

// ─── Create the Control Panel Window ───
function createWindow() {
  console.log('[Main] Creating BrowserWindow...');

  mainWindow = new BrowserWindow({
    width: 520,
    height: 700,
    minWidth: 420,
    minHeight: 550,
    title: 'LANtern — Control Panel',
    backgroundColor: '#0a0a0f',
    show: true,
    center: true,
    frame: true,
    resizable: true,
    alwaysOnTop: true, // Temporarily on top so it's visible
    webPreferences: {
      preload: path.join(__dirname, 'electron-ui', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  console.log('[Main] Loading index.html...');
  mainWindow.loadFile(path.join(__dirname, 'electron-ui', 'index.html'));

  // Force focus the window
  mainWindow.focus();
  mainWindow.moveTop();

  // Disable alwaysOnTop after 3 seconds (just needed to get visible initially)
  setTimeout(() => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setAlwaysOnTop(false);
    }
  }, 3000);

  // Remove the menu bar for a cleaner look
  mainWindow.setMenuBarVisibility(false);

  // Log renderer errors to stdout for debugging
  mainWindow.webContents.on('console-message', (_event, level, message) => {
    console.log(`[Renderer] ${message}`);
  });

  mainWindow.webContents.on('did-fail-load', (_event, errorCode, errorDescription) => {
    console.error(`[LoadFail] ${errorCode}: ${errorDescription}`);
  });

  mainWindow.webContents.on('did-finish-load', () => {
    console.log('[Main] Page loaded successfully');
  });

  // Minimize to tray instead of closing (only when server is running)
  mainWindow.on('close', (event) => {
    if (isServerRunning && !app.isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// ─── System Tray ───
function createTray() {
  try {
    // Create a 16x16 purple square icon for the tray
    const icon = nativeImage.createEmpty();
    tray = new Tray(icon);
    tray.setToolTip('LANtern');
    updateTrayMenu();

    tray.on('double-click', () => {
      if (mainWindow) {
        mainWindow.show();
        mainWindow.focus();
      }
    });
    console.log('[Main] Tray created');
  } catch (err) {
    console.log('[Main] Tray creation failed (non-critical):', err.message);
    // Tray is optional — app still works without it
  }
}

function updateTrayMenu() {
  if (!tray) return;
  try {
    const contextMenu = Menu.buildFromTemplate([
      {
        label: 'Show Control Panel',
        click: () => {
          if (mainWindow) {
            mainWindow.show();
            mainWindow.focus();
          }
        },
      },
      { type: 'separator' },
      {
        label: isServerRunning ? '● Server Running' : '○ Server Stopped',
        enabled: false,
      },
      {
        label: isServerRunning ? 'Stop Server' : 'Start Server',
        click: () => {
          if (isServerRunning) stopServer();
          else startServer();
        },
      },
      { type: 'separator' },
      {
        label: 'Quit LANtern',
        click: () => {
          app.isQuitting = true;
          stopServer();
          app.quit();
        },
      },
    ]);
    tray.setContextMenu(contextMenu);
  } catch (err) {
    console.log('[Main] Tray menu update failed:', err.message);
  }
}

// ─── Get Local IPs ───
function getLocalIPs() {
  const interfaces = os.networkInterfaces();
  const addresses = [];
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        addresses.push(iface.address);
      }
    }
  }
  return addresses;
}

// ─── Start Server ───
function startServer() {
  if (serverProcess) return;

  const serverPath = path.join(__dirname, 'server.js');
  console.log('[Main] Starting server from:', serverPath);

  sendLog('Starting LANtern server...', 'info');

  try {
    serverProcess = fork(serverPath, [], {
      cwd: __dirname,
      silent: true, // Capture stdout/stderr
      env: { ...process.env },
    });

    console.log('[Main] Server process forked, PID:', serverProcess.pid);

    serverProcess.stdout.on('data', (data) => {
      const msg = data.toString().trim();
      if (msg) {
        sendLog(msg, 'stdout');
        console.log('[Server]', msg);

        // Detect when server is ready — parse port from output
        if (msg.includes('Server running on port')) {
          isServerRunning = true;
          sendStatus({ running: true });
          updateTrayMenu();

          // Send network info
          const portMatch = msg.match(/port (\d+)/);
          const port = portMatch ? portMatch[1] : '3000';
          const ips = getLocalIPs();
          sendNetworkInfo({
            local: `http://localhost:${port}`,
            addresses: ips.map((ip) => `http://${ip}:${port}`),
            port,
          });
        }
      }
    });

    serverProcess.stderr.on('data', (data) => {
      const msg = data.toString().trim();
      if (msg) {
        sendLog(msg, 'stderr');
        console.log('[Server:err]', msg);
      }
    });

    serverProcess.on('error', (err) => {
      console.error('[Main] Server process error:', err.message);
      sendLog(`Failed to start server: ${err.message}`, 'error');
      cleanupServer();
    });

    serverProcess.on('exit', (code, signal) => {
      if (code !== null && code !== 0) {
        sendLog(`Server exited with code ${code}`, 'error');
      } else if (signal) {
        sendLog(`Server killed by signal ${signal}`, 'info');
      } else {
        sendLog('Server stopped', 'info');
      }
      cleanupServer();
    });
  } catch (err) {
    console.error('[Main] Failed to fork server:', err.message);
    sendLog(`Failed to start server: ${err.message}`, 'error');
  }
}

// ─── Stop Server ───
function stopServer() {
  if (!serverProcess) return;

  sendLog('Stopping server...', 'info');

  try {
    serverProcess.kill('SIGTERM');
    // Force kill after 3 seconds if still running
    const forceKillTimer = setTimeout(() => {
      if (serverProcess) {
        serverProcess.kill('SIGKILL');
      }
    }, 3000);

    serverProcess.once('exit', () => {
      clearTimeout(forceKillTimer);
    });
  } catch (err) {
    sendLog(`Error stopping server: ${err.message}`, 'error');
    cleanupServer();
  }
}

function cleanupServer() {
  serverProcess = null;
  isServerRunning = false;
  sendStatus({ running: false });
  updateTrayMenu();
}

// ─── IPC Communication ───
function sendLog(message, type) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('server:log', { message, type });
  }
}

function sendStatus(status) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('server:status', status);
  }
}

function sendNetworkInfo(info) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('server:network', info);
  }
}

// ─── IPC Handlers ───
ipcMain.handle('server:start', () => {
  console.log('[Main] IPC: server:start received');
  startServer();
  return { ok: true };
});

ipcMain.handle('server:stop', () => {
  console.log('[Main] IPC: server:stop received');
  stopServer();
  return { ok: true };
});

ipcMain.handle('open:browser', (_event, url) => {
  shell.openExternal(url);
  return { ok: true };
});

// ─── App Lifecycle ───
app.whenReady().then(() => {
  console.log('[Main] App ready, creating window...');
  createWindow();
  createTray();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    } else if (mainWindow) {
      mainWindow.show();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && !isServerRunning) {
    app.quit();
  }
});

app.on('before-quit', () => {
  app.isQuitting = true;
  stopServer();
});

// Graceful shutdown
process.on('SIGINT', () => {
  stopServer();
  app.quit();
});

process.on('SIGTERM', () => {
  stopServer();
  app.quit();
});
