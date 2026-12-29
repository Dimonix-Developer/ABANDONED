const { app, BrowserWindow, ipcMain } = require("electron");
const fs = require("node:fs");
const path = require("node:path");

let splashWindow = null;
let gameWindow = null;
const splashStartedAt = Date.now();
const MIN_SPLASH_MS = 2200;

app.setName("UCHI Game Launch Helper");

function createSplashWindow() {
  splashWindow = new BrowserWindow({
    width: 760,
    height: 430,
    minWidth: 760,
    minHeight: 430,
    center: true,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    autoHideMenuBar: true,
    backgroundColor: "#101820",
    title: "UCHI Game Launch Helper",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  splashWindow.loadFile(path.join(__dirname, "splash.html"));
  splashWindow.on("closed", () => { splashWindow = null; });
}

function closeSplash() {
  if (splashWindow && !splashWindow.isDestroyed()) splashWindow.close();
}

function showGameWindow() {
  if (!gameWindow || gameWindow.isDestroyed()) return;
  const wait = Math.max(0, MIN_SPLASH_MS - (Date.now() - splashStartedAt));
  setTimeout(() => {
    if (!gameWindow || gameWindow.isDestroyed()) return;
    gameWindow.show();
    closeSplash();
  }, wait);
}

function createGameWindow() {
  const gamePath = path.join(__dirname, "../dist/index.html");
  if (!fs.existsSync(gamePath)) {
    app.whenReady().then(() => {
      const { dialog } = require("electron");
      dialog.showErrorBox(
        "UCHI Game Launch Helper",
        "Не найдены файлы ABANDONED. Переустанови игру или собери её заново."
      );
      app.quit();
    });
    return;
  }

  gameWindow = new BrowserWindow({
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

  gameWindow.loadFile(gamePath);
  gameWindow.once("ready-to-show", showGameWindow);
  gameWindow.webContents.on("did-fail-load", (_event, code, description) => {
    if (gameWindow && !gameWindow.isDestroyed()) gameWindow.show();
    closeSplash();
    const { dialog } = require("electron");
    dialog.showErrorBox(
      "Не удалось запустить ABANDONED",
      `Ошибка загрузки игры (${code}): ${description}`
    );
  });
  gameWindow.on("closed", () => { gameWindow = null; });
}

ipcMain.on("app:quit", event => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (win && !win.isDestroyed()) win.close();
});

app.whenReady().then(() => {
  createSplashWindow();
  createGameWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createSplashWindow();
      createGameWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
