const { app, BrowserWindow, dialog } = require("electron");
const { spawn } = require("child_process");
const fs = require("fs");
const http = require("http");
const net = require("net");
const path = require("path");

let serverProcess = null;
let mainWindow = null;

function findFreePort(preferredPort = 3000) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.unref();
    server.on("error", () => {
      const fallback = net.createServer();
      fallback.unref();
      fallback.listen(0, "127.0.0.1", () => {
        const addr = fallback.address();
        const port = typeof addr === "object" && addr ? addr.port : 3000;
        fallback.close(() => resolve(port));
      });
    });
    server.listen(preferredPort, "127.0.0.1", () => {
      server.close(() => resolve(preferredPort));
    });
  });
}

function waitForHealth(port, timeoutMs = 20000) {
  const deadline = Date.now() + timeoutMs;
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const req = http.get(
        { hostname: "127.0.0.1", port, path: "/api/health", timeout: 1500 },
        (res) => {
          res.resume();
          if (res.statusCode === 200) {
            resolve();
          } else if (Date.now() < deadline) {
            setTimeout(attempt, 250);
          } else {
            reject(new Error(`Server health check returned HTTP ${res.statusCode}`));
          }
        }
      );
      req.on("error", () => {
        if (Date.now() < deadline) {
          setTimeout(attempt, 250);
        } else {
          reject(new Error("Timed out waiting for local studio server to start."));
        }
      });
      req.on("timeout", () => {
        req.destroy();
      });
    };
    attempt();
  });
}

function resolveFfmpegPath() {
  const bundled = path.join(process.resourcesPath || "", "bin", process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg");
  if (fs.existsSync(bundled)) {
    return bundled;
  }
  const localDev = path.join(__dirname, "bin", process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg");
  if (fs.existsSync(localDev)) {
    return localDev;
  }
  return "";
}

function startLocalServer(port) {
  const appRoot = app.getAppPath();
  const serverEntry = path.join(appRoot, "dist", "server.js");
  const dataDir = path.join(app.getPath("userData"), "studio_data");
  fs.mkdirSync(dataDir, { recursive: true });

  const env = {
    ...process.env,
    ELECTRON_RUN_AS_NODE: "1",
    HOST: "127.0.0.1",
    PORT: String(port),
    STUDIO_DATA_DIR: dataDir,
  };

  const ffmpegPath = resolveFfmpegPath();
  if (ffmpegPath) {
    env.FFMPEG_PATH = ffmpegPath;
  }

  serverProcess = spawn(process.execPath, [serverEntry], {
    cwd: appRoot,
    env,
    stdio: "ignore",
    windowsHide: true,
  });

  serverProcess.on("exit", () => {
    serverProcess = null;
  });
}

function stopLocalServer() {
  if (serverProcess && !serverProcess.killed) {
    try {
      serverProcess.kill();
    } catch {
      // ignore termination errors
    }
    serverProcess = null;
  }
}

function createWindow(port) {
  const appUrl = `http://127.0.0.1:${port}`;
  const iconPath = path.join(app.getAppPath(), "app_icon.ico");

  mainWindow = new BrowserWindow({
    width: 1320,
    height: 880,
    minWidth: 960,
    minHeight: 680,
    title: "Voice Clone Studio",
    backgroundColor: "#0a0d14",
    autoHideMenuBar: true,
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  mainWindow.webContents.on("will-navigate", (event, targetUrl) => {
    if (!targetUrl.startsWith(appUrl)) {
      event.preventDefault();
    }
  });

  mainWindow.loadURL(appUrl);
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

const gotSingleLock = app.requestSingleInstanceLock();
if (!gotSingleLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    try {
      const port = await findFreePort(3000);
      startLocalServer(port);
      await waitForHealth(port);
      createWindow(port);
    } catch (err) {
      dialog.showErrorBox(
        "Voice Clone Studio — Startup Error",
        err instanceof Error ? err.message : String(err)
      );
      stopLocalServer();
      app.quit();
    }
  });

  app.on("before-quit", () => {
    stopLocalServer();
  });

  app.on("window-all-closed", () => {
    stopLocalServer();
    app.quit();
  });
}
