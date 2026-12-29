const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("node:path");

let splashWindow = null;
const splashStartedAt = Date.now();

function createSplashWindow() {
  splashWindow = new BrowserWindow({
    width: 980,
    height: 540,
    minWidth: 720,
    minHeight: 420,
    center: true,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    autoHideMenuBar: true,
    backgroundColor: "#ed596e",
    title: "ABANDONED",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  splashWindow.loadFile(path.join(__dirname, "splash.html"));
  splashWindow.on("closed", () => { splashWindow = null; });
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 800,
    minHeight: 560,
    show: false,
    backgroundColor: "#090d16",
    title: "ABANDONED",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, "preload.cjs")
    }
  });

  win.loadFile(path.join(__dirname, "../dist/index.html"));

  win.once("ready-to-show", () => {
    const remaining = Math.max(0, 2800 - (Date.now() - splashStartedAt));
    setTimeout(() => {
      if (win.isDestroyed()) return;
      win.show();
      if (splashWindow && !splashWindow.isDestroyed()) splashWindow.close();
    }, remaining);
  });

  win.webContents.on("did-fail-load", () => {
    if (!win.isDestroyed()) win.show();
    if (splashWindow && !splashWindow.isDestroyed()) splashWindow.close();
  });
}

ipcMain.on("app:quit", event => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (win && !win.isDestroyed()) win.close();
});

app.whenReady().then(() => {
  createSplashWindow();
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createSplashWindow();
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
