const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("uchiApp", Object.freeze({
  quit: () => ipcRenderer.send("app:quit")
}));
