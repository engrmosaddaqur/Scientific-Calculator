const { app, BrowserWindow, Menu, shell, screen } = require('electron');
const path = require('path');

function createWindow() {
  Menu.setApplicationMenu(null);

  const workArea = screen.getPrimaryDisplay().workAreaSize;
  const targetWidth = Math.min(400, Math.max(320, workArea.width - 24));
  const targetHeight = Math.min(720, Math.max(520, workArea.height - 32));
  const iconFile = process.platform === 'win32' ? 'icon.ico' : 'icon.png';

  const win = new BrowserWindow({
    width: targetWidth,
    height: targetHeight,
    minWidth: 320,
    minHeight: 520,
    useContentSize: true,
    title: 'S-Calculator',
    icon: path.join(__dirname, iconFile),
    backgroundColor: '#0B0D11',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  const indexPath = path.join(__dirname, '..', 'dist', 'index.html');
  win.loadFile(indexPath);

  let retriedLoad = false;
  win.webContents.on('did-fail-load', () => {
    if (!retriedLoad) {
      retriedLoad = true;
      setTimeout(() => {
        if (!win.isDestroyed()) {
          win.loadFile(indexPath);
        }
      }, 250);
    }
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });
}

app.whenReady().then(() => {
  if (process.platform === 'win32') {
    app.setAppUserModelId('com.mosaddaq.scalculator');
  }
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
