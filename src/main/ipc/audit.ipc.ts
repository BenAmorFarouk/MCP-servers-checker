import { ipcMain, dialog } from 'electron'
import { auditConfig } from '../services/staticAuditor'

export function registerAuditIpc(): void {
  ipcMain.handle('audit:scan', async (_event, filePath?: string) => {
    let target = filePath
    if (!target) {
      const result = await dialog.showOpenDialog({
        title: 'Select MCP Config File',
        filters: [{ name: 'JSON', extensions: ['json'] }],
        properties: ['openFile']
      })
      if (result.canceled || result.filePaths.length === 0) return null
      target = result.filePaths[0]
    }
    return auditConfig(target)
  })
}
