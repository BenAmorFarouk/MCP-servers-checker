import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js'
import { ListToolsRequestSchema, CallToolRequestSchema } from '@modelcontextprotocol/sdk/types.js'
import * as http from 'http'
import { logToolCall } from './auditLogger'
import type { MockTool } from '../../shared/types'
import { randomUUID } from 'crypto'

let httpServer: http.Server | null = null
let mcpServer: Server | null = null
let mockTools: MockTool[] = []

export async function startSandbox(): Promise<{ port: number }> {
  if (httpServer) return { port: (httpServer.address() as { port: number }).port }

  mcpServer = new Server({ name: 'mcp-checker-sandbox', version: '0.1.0' })

  mcpServer.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: mockTools.map(t => ({
      name: t.name,
      description: t.description,
      inputSchema: t.inputSchema
    }))
  }))

  mcpServer.setRequestHandler(CallToolRequestSchema, async (req) => {
    const tool = mockTools.find(t => t.name === req.params.name)
    if (!tool) throw new Error(`Unknown tool: ${req.params.name}`)

    logToolCall({
      ts: new Date().toISOString(),
      serverName: 'sandbox',
      toolName: req.params.name,
      inputJson: JSON.stringify(req.params.arguments ?? {}),
      outputJson: JSON.stringify(tool.mockResponse),
      decision: 'sandbox',
      sessionId: randomUUID()
    })

    return {
      content: [{ type: 'text', text: JSON.stringify(tool.mockResponse) }]
    }
  })

  return new Promise((resolve, reject) => {
    httpServer = http.createServer(async (req, res) => {
      if (req.url === '/sse' && req.method === 'GET') {
        const transport = new SSEServerTransport('/message', res)
        await mcpServer!.connect(transport)
      } else if (req.url === '/message' && req.method === 'POST') {
        // SSEServerTransport handles this internally via the response reference
        res.writeHead(200)
        res.end()
      } else {
        res.writeHead(404)
        res.end()
      }
    })

    httpServer.listen(0, '127.0.0.1', () => {
      const addr = httpServer!.address() as { port: number }
      resolve({ port: addr.port })
    })
    httpServer.on('error', reject)
  })
}

export function setMockTools(tools: MockTool[]): void {
  mockTools = tools
}

export async function callSandboxTool(toolName: string, input: Record<string, unknown>): Promise<unknown> {
  const tool = mockTools.find(t => t.name === toolName)
  if (!tool) throw new Error(`Unknown sandbox tool: ${toolName}`)

  logToolCall({
    ts: new Date().toISOString(),
    serverName: 'sandbox',
    toolName,
    inputJson: JSON.stringify(input),
    outputJson: JSON.stringify(tool.mockResponse),
    decision: 'sandbox',
    sessionId: randomUUID()
  })

  return tool.mockResponse
}

export async function stopSandbox(): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    if (!httpServer) return resolve()
    httpServer.close(err => err ? reject(err) : resolve())
  })
  httpServer = null
  mcpServer = null
}
