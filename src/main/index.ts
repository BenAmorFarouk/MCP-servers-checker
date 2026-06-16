import { app, BrowserWindow, shell } from 'electron'
import { join } from 'path'
import { registerAuditIpc } from './ipc/audit.ipc'
import { registerRegistryIpc } from './ipc/registry.ipc'
import { registerMonitorIpc } from './ipc/monitor.ipc'
import { registerLoggerIpc } from './ipc/logger.ipc'
import { registerSandboxIpc } from './ipc/sandbox.ipc'
import { initDb } from './services/auditLogger'

let mainWindow: BrowserWindow | null = null

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    titleBarStyle: 'hiddenInset',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  mainWindow.on('ready-to-show', () => mainWindow!.show())

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  initDb()
  registerAuditIpc()
  registerRegistryIpc()
  registerMonitorIpc(mainWindow)
  registerLoggerIpc()
  registerSandboxIpc()

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
