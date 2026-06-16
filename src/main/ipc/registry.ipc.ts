import { ipcMain } from 'electron'
import { checkRegistry, listRegistry, removeFromRegistry } from '../services/registryChecker'

export function registerRegistryIpc(): void {
  ipcMain.handle('registry:check', (_event, url: string) => checkRegistry(url))
  ipcMain.handle('registry:list', () => listRegistry())
  ipcMain.handle('registry:remove', (_event, url: string) => removeFromRegistry(url))
}
