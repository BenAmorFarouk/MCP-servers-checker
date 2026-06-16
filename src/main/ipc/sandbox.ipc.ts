import { ipcMain } from 'electron'
import { startSandbox, stopSandbox, setMockTools, callSandboxTool } from '../services/sandboxServer'
import type { MockTool } from '../../shared/types'

export function registerSandboxIpc(): void {
  ipcMain.handle('sandbox:start', () => startSandbox())
  ipcMain.handle('sandbox:stop', () => stopSandbox())
  ipcMain.handle('sandbox:set-tools', (_event, tools: MockTool[]) => setMockTools(tools))
  ipcMain.handle('sandbox:call-tool', (_event, toolName: string, input: Record<string, unknown>) =>
    callSandboxTool(toolName, input)
  )
}
