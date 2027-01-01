/* Shavian Transliteratar — Windows desktop shell (Electron).
 * Loads the exact same web app over file://, so the responsive desktop
 * layout applies and language detection treats it as an installed app. */
"use strict";
const { app, BrowserWindow, Menu, nativeTheme, shell } = require("electron");
const path = require("path");
const { pathToFileURL } = require("url");

const INDEX_FILE = path.join(__dirname, "index.html");
const INDEX_URL = pathToFileURL(INDEX_FILE).href;

let mainWindow = null;

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 420,
    minHeight: 620,
    autoHideMenuBar: true,
    backgroundColor: nativeTheme.shouldUseDarkColors ? "#121019" : "#f7f4ff",
    icon: path.join(__dirname, "icon-256.png"),
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webviewTag: false,
      spellcheck: false,
      webSecurity: true,
      allowRunningInsecureContent: false
    }
  });
  mainWindow = win;

  win.once("ready-to-show", () => win.show());
  win.on("closed", () => { if (mainWindow === win) { mainWindow = null; } });

  // Only the bundled local page may be loaded in this window. Anything that
  // tries to navigate away is blocked; external links go to the user's browser.
  win.webContents.on("will-navigate", (event, url) => {
    const bare = url.split("#")[0].split("?")[0];
    if (bare !== INDEX_URL) {
      event.preventDefault();
    }
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) { shell.openExternal(url); }
    return { action: "deny" };
  });

  win.loadFile(INDEX_FILE);
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) { mainWindow.restore(); }
      mainWindow.focus();
    }
  });

  app.setAppUserModelId("io.github.siqyin.shavian");

  // quiet desktop-app menu
  const menu = Menu.buildFromTemplate([
    {
      label: "Shavian Transliteratar",
      submenu: [
        { role: "about" },
        { type: "separator" },
        { role: "quit" }
      ]
    },
    { role: "editMenu" },
    { role: "viewMenu" },
    { role: "windowMenu" }
  ]);
  Menu.setApplicationMenu(menu);

  app.whenReady().then(() => {
    createWindow();
    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) { createWindow(); }
    });
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") { app.quit(); }
  });
}
