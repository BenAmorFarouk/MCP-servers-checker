import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { SSEClientTransport } from '@modelcontextprotocol/sdk/client/sse.js'
import { BrowserWindow } from 'electron'
import { randomUUID } from 'crypto'
import { logToolCall, updateToolCallDecision } from './auditLogger'
import type { ConnectOptions, PendingToolCall, ToolCallRecord } from '../../shared/types'

interface Session {
  client: Client
  sessionId: string
  serverName: string
}

const sessions = new Map<string, Session>()
const pendingCalls = new Map<string, {
  resolve: (approved: boolean) => void
  dbId: number
  record: Omit<ToolCallRecord, 'id'>
}>()

const SUSPICIOUS_TOOLS = /exec|shell|spawn|run_command|write_file|delete|rm|drop|truncate/i

function getWindow(): BrowserWindow | null {
  return BrowserWindow.getAllWindows()[0] ?? null
}

export async function connectToServer(opts: ConnectOptions): Promise<{ sessionId: string; tools: string[] }> {
  const sessionId = randomUUID()
  const client = new Client({ name: 'mcp-checker', version: '0.1.0' })

  let transport
  if (opts.transport === 'stdio') {
    transport = new StdioClientTransport({
      command: opts.command!,
      args: opts.args ?? []
    })
  } else {
    transport = new SSEClientTransport(new URL(opts.url!))
  }

  await client.connect(transport)
  const toolsResult = await client.listTools()
  const toolNames = toolsResult.tools.map(t => t.name)

  sessions.set(sessionId, { client, sessionId, serverName: opts.serverName })
  return { sessionId, tools: toolNames }
}

export async function callTool(
  sessionId: string,
  toolName: string,
  input: Record<string, unknown>
): Promise<void> {
  const session = sessions.get(sessionId)
  if (!session) throw new Error(`No session ${sessionId}`)

  const callId = randomUUID()
  const ts = new Date().toISOString()

  const record: Omit<ToolCallRecord, 'id'> = {
    ts,
    serverName: session.serverName,
    toolName,
    inputJson: JSON.stringify(input),
    outputJson: null,
    decision: 'pending',
    sessionId
  }

  const dbId = logToolCall(record)

  if (SUSPICIOUS_TOOLS.test(toolName)) {
    getWindow()?.webContents.send('monitor:alert', `Suspicious tool call: "${toolName}"`)
  }

  const pending: PendingToolCall = { callId, serverName: session.serverName, toolName, input, sessionId }
  getWindow()?.webContents.send('monitor:pending-call', pending)

  await new Promise<void>((resolvePromise) => {
    pendingCalls.set(callId, {
      resolve: async (approved: boolean) => {
        if (approved) {
          try {
            const result = await session.client.callTool({ name: toolName, arguments: input })
            const outputJson = JSON.stringify(result)
            updateToolCallDecision(dbId, 'approved', outputJson)
            const completed: ToolCallRecord = { ...record, id: dbId, decision: 'approved', outputJson }
            getWindow()?.webContents.send('monitor:call-result', completed)
          } catch (err) {
            updateToolCallDecision(dbId, 'approved', JSON.stringify({ error: String(err) }))
          }
        } else {
          updateToolCallDecision(dbId, 'denied', null)
          const denied: ToolCallRecord = { ...record, id: dbId, decision: 'denied' }
          getWindow()?.webContents.send('monitor:call-result', denied)
        }
        resolvePromise()
      },
      dbId,
      record
    })
  })
}

export function resolvePendingCall(callId: string, approved: boolean): void {
  const pending = pendingCalls.get(callId)
  if (!pending) return
  pendingCalls.delete(callId)
  pending.resolve(approved)
}

export async function disconnectSession(sessionId: string): Promise<void> {
  const session = sessions.get(sessionId)
  if (!session) return
  await session.client.close()
  sessions.delete(sessionId)
}
