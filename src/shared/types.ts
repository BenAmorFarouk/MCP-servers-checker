export type Severity = 'PASS' | 'WARN' | 'FAIL'

export interface Finding {
  ruleId: string
  severity: Severity
  message: string
  detail?: string
}

export interface AuditResult {
  filePath: string
  findings: Finding[]
  scannedAt: string
}

export type ServerRating = 'Safe' | 'Caution' | 'Risky'

export interface RegistryEntry {
  url: string
  name: string
  rating: ServerRating
  findings: Finding[]
  checkedAt: string
}

export interface ToolCallRecord {
  id?: number
  ts: string
  serverName: string
  toolName: string
  inputJson: string
  outputJson: string | null
  decision: 'approved' | 'denied' | 'sandbox' | 'pending'
  sessionId: string
}

export interface PendingToolCall {
  callId: string
  serverName: string
  toolName: string
  input: Record<string, unknown>
  sessionId: string
}

export interface MockTool {
  name: string
  description: string
  inputSchema: Record<string, unknown>
  mockResponse: unknown
}

export interface LogQuery {
  serverName?: string
  toolName?: string
  decision?: string
  from?: string
  to?: string
  limit?: number
}

export interface ConnectOptions {
  transport: 'stdio' | 'sse'
  command?: string
  args?: string[]
  url?: string
  serverName: string
}
