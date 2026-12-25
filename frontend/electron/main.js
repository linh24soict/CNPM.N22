const { app, BrowserWindow, dialog } = require('electron');
const fs = require('fs');
const http = require('http');
const path = require('path');

// Cổng 5173 trùng origin mà backend đã cho phép trong CORS
const PORT = 5173;
const DIST = path.join(__dirname, '..', 'dist');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function serveDist() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      let file = path.join(DIST, pathname);
      if (!file.startsWith(DIST) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        file = path.join(DIST, 'index.html');
      }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
      res.end(fs.readFileSync(file));
    });
    server.once('error', reject);
    server.listen(PORT, 'localhost', resolve);
  });
}

function createWindow() {
  const window = new BrowserWindow({
    width: 1366,
    height: 850,
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true },
  });
  // Cho phép cửa sổ trống/blob để xem và in biên nhận
  window.webContents.setWindowOpenHandler(({ url }) => ({
    action: url === '' || url === 'about:blank' || url.startsWith('blob:') ? 'allow' : 'deny',
  }));
  window.loadURL(`http://localhost:${PORT}`);
}

app.whenReady().then(async () => {
  try {
    if (app.isPackaged) await serveDist();
    createWindow();
  } catch (error) {
    dialog.showErrorBox('Không mở được ứng dụng', `Cổng ${PORT} đang được dùng. ${error.message}`);
    app.quit();
  }
});

app.on('window-all-closed', () => app.quit());
