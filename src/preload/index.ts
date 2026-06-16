import { contextBridge, ipcRenderer } from 'electron'
import type {
  AuditResult,
  RegistryEntry,
  PendingToolCall,
  ToolCallRecord,
  MockTool,
  LogQuery,
  ConnectOptions
} from '../shared/types'

const api = {
  // Static auditor
  auditScan: (filePath: string): Promise<AuditResult> =>
    ipcRenderer.invoke('audit:scan', filePath),

  // Registry / catalog checker
  registryCheck: (url: string): Promise<RegistryEntry> =>
    ipcRenderer.invoke('registry:check', url),
  registryList: (): Promise<RegistryEntry[]> =>
    ipcRenderer.invoke('registry:list'),
  registryRemove: (url: string): Promise<void> =>
    ipcRenderer.invoke('registry:remove', url),

  // Runtime monitor
  monitorConnect: (opts: ConnectOptions): Promise<{ sessionId: string; tools: string[] }> =>
    ipcRenderer.invoke('monitor:connect', opts),
  monitorDisconnect: (sessionId: string): Promise<void> =>
    ipcRenderer.invoke('monitor:disconnect', sessionId),
  monitorCallTool: (sessionId: string, toolName: string, input: Record<string, unknown>): Promise<void> =>
    ipcRenderer.invoke('monitor:call-tool', sessionId, toolName, input),
  monitorResolve: (callId: string, approved: boolean): Promise<void> =>
    ipcRenderer.invoke('monitor:resolve', callId, approved),
  onPendingCall: (cb: (call: PendingToolCall) => void) => {
    const handler = (_: unknown, call: PendingToolCall) => cb(call)
    ipcRenderer.on('monitor:pending-call', handler)
    return () => ipcRenderer.removeListener('monitor:pending-call', handler)
  },
  onCallResult: (cb: (record: ToolCallRecord) => void) => {
    const handler = (_: unknown, record: ToolCallRecord) => cb(record)
    ipcRenderer.on('monitor:call-result', handler)
    return () => ipcRenderer.removeListener('monitor:call-result', handler)
  },
  onAlert: (cb: (msg: string) => void) => {
    const handler = (_: unknown, msg: string) => cb(msg)
    ipcRenderer.on('monitor:alert', handler)
    return () => ipcRenderer.removeListener('monitor:alert', handler)
  },

  // Audit log
  logQuery: (query: LogQuery): Promise<ToolCallRecord[]> =>
    ipcRenderer.invoke('log:query', query),
  logExport: (format: 'json' | 'csv'): Promise<string> =>
    ipcRenderer.invoke('log:export', format),
  logStats: (): Promise<{ total: number; approved: number; denied: number; sandbox: number }> =>
    ipcRenderer.invoke('log:stats'),

  // Sandbox
  sandboxStart: (): Promise<{ port: number }> =>
    ipcRenderer.invoke('sandbox:start'),
  sandboxStop: (): Promise<void> =>
    ipcRenderer.invoke('sandbox:stop'),
  sandboxSetTools: (tools: MockTool[]): Promise<void> =>
    ipcRenderer.invoke('sandbox:set-tools', tools),
  sandboxCallTool: (toolName: string, input: Record<string, unknown>): Promise<unknown> =>
    ipcRenderer.invoke('sandbox:call-tool', toolName, input)
}

contextBridge.exposeInMainWorld('api', api)

export type API = typeof api
