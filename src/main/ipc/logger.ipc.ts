import { ipcMain, app } from 'electron'
import { join } from 'path'
import { writeFileSync } from 'fs'
import { queryLogs, exportLogs, getStats } from '../services/auditLogger'
import type { LogQuery } from '../../shared/types'

export function registerLoggerIpc(): void {
  ipcMain.handle('log:query', (_event, query: LogQuery) => queryLogs(query))

  ipcMain.handle('log:stats', () => getStats())

  ipcMain.handle('log:export', async (_event, format: 'json' | 'csv') => {
    const content = exportLogs(format)
    const ext = format === 'json' ? 'json' : 'csv'
    const outPath = join(app.getPath('downloads'), `mcp-audit-${Date.now()}.${ext}`)
    writeFileSync(outPath, content, 'utf-8')
    return outPath
  })
}
