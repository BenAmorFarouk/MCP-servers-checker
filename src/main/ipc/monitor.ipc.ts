import { ipcMain } from 'electron'
import { connectToServer, callTool, resolvePendingCall, disconnectSession } from '../services/runtimeMonitor'
import type { ConnectOptions } from '../../shared/types'

export function registerMonitorIpc(_win: Electron.BrowserWindow | null): void {
  ipcMain.handle('monitor:connect', (_event, opts: ConnectOptions) => connectToServer(opts))

  ipcMain.handle('monitor:disconnect', (_event, sessionId: string) => disconnectSession(sessionId))

  ipcMain.handle('monitor:call-tool', (_event, sessionId: string, toolName: string, input: Record<string, unknown>) =>
    callTool(sessionId, toolName, input)
  )

  ipcMain.handle('monitor:resolve', (_event, callId: string, approved: boolean) => {
    resolvePendingCall(callId, approved)
  })
}
