import { useEffect, useRef, useState } from 'react'
import type { PendingToolCall, ToolCallRecord } from '../../shared/types'
import ToolCallCard from '../components/ToolCallCard'

interface ConnectForm {
  serverName: string
  transport: 'stdio' | 'sse'
  command: string
  args: string
  url: string
}

export default function RuntimeMonitor() {
  const [form, setForm] = useState<ConnectForm>({
    serverName: '',
    transport: 'stdio',
    command: '',
    args: '',
    url: ''
  })
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [tools, setTools] = useState<string[]>([])
  const [pending, setPending] = useState<PendingToolCall[]>([])
  const [history, setHistory] = useState<ToolCallRecord[]>([])
  const [alerts, setAlerts] = useState<string[]>([])
  const [connecting, setConnecting] = useState(false)
  const [manualTool, setManualTool] = useState('')
  const [manualInput, setManualInput] = useState('{}')
  const historyRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const offPending = window.api.onPendingCall(call => {
      setPending(prev => [...prev, call])
    })
    const offResult = window.api.onCallResult(record => {
      setPending(prev => prev.filter(p => p.sessionId !== record.sessionId || p.toolName !== record.toolName))
      setHistory(prev => [record, ...prev])
    })
    const offAlert = window.api.onAlert(msg => {
      setAlerts(prev => [...prev.slice(-4), msg])
    })
    return () => { offPending(); offResult(); offAlert() }
  }, [])

  async function handleConnect() {
    setConnecting(true)
    try {
      const result = await window.api.monitorConnect({
        serverName: form.serverName || 'unnamed',
        transport: form.transport,
        command: form.command || undefined,
        args: form.args ? form.args.split(' ') : undefined,
        url: form.url || undefined
      })
      setSessionId(result.sessionId)
      setTools(result.tools)
    } catch (err) {
      setAlerts(prev => [...prev, `Connection failed: ${String(err)}`])
    } finally {
      setConnecting(false)
    }
  }

  async function handleDisconnect() {
    if (!sessionId) return
    await window.api.monitorDisconnect(sessionId)
    setSessionId(null)
    setTools([])
    setPending([])
  }

  async function handleCall() {
    if (!sessionId || !manualTool) return
    try {
      const input = JSON.parse(manualInput)
      await window.api.monitorCallTool(sessionId, manualTool, input)
    } catch (err) {
      setAlerts(prev => [...prev, `Call error: ${String(err)}`])
    }
  }

  function handleApprove(callId: string) {
    window.api.monitorResolve(callId, true)
    setPending(prev => prev.filter(p => p.callId !== callId))
  }

  function handleDeny(callId: string) {
    window.api.monitorResolve(callId, false)
    setPending(prev => prev.filter(p => p.callId !== callId))
  }

  return (
    <div className="p-8 max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">Runtime Monitor</h1>
        <p className="text-gray-500 text-sm">Connect to a live MCP server with human-in-the-loop approval.</p>
      </div>

      {/* Alerts */}
      {alerts.length > 0 && (
        <div className="space-y-1">
          {alerts.map((a, i) => (
            <div key={i} className="bg-red-900/30 border border-red-700 rounded-lg px-4 py-2 text-red-300 text-sm">
              ⚠ {a}
            </div>
          ))}
        </div>
      )}

      {/* Connection panel */}
      {!sessionId ? (
        <div className="bg-[#12121a] border border-gray-800 rounded-xl p-6 space-y-4">
          <h2 className="text-sm font-semibold text-gray-300">Connect to Server</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Server Name</label>
              <input
                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-indigo-500"
                value={form.serverName}
                onChange={e => setForm(f => ({ ...f, serverName: e.target.value }))}
                placeholder="my-mcp-server"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Transport</label>
              <select
                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none"
                value={form.transport}
                onChange={e => setForm(f => ({ ...f, transport: e.target.value as 'stdio' | 'sse' }))}
              >
                <option value="stdio">stdio</option>
                <option value="sse">SSE</option>
              </select>
            </div>
            {form.transport === 'stdio' ? (
              <>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Command</label>
                  <input
                    className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-indigo-500"
                    value={form.command}
                    onChange={e => setForm(f => ({ ...f, command: e.target.value }))}
                    placeholder="npx @modelcontextprotocol/server-filesystem"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Args (space-separated)</label>
                  <input
                    className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-indigo-500"
                    value={form.args}
                    onChange={e => setForm(f => ({ ...f, args: e.target.value }))}
                    placeholder="/home/user/docs"
                  />
                </div>
              </>
            ) : (
              <div className="col-span-2">
                <label className="text-xs text-gray-500 mb-1 block">SSE URL</label>
                <input
                  className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-indigo-500"
                  value={form.url}
                  onChange={e => setForm(f => ({ ...f, url: e.target.value }))}
                  placeholder="http://localhost:3000/sse"
                />
              </div>
            )}
          </div>
          <button
            onClick={handleConnect}
            disabled={connecting}
            className="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-sm"
          >
            {connecting ? 'Connecting…' : 'Connect'}
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-4">
          <span className="text-sm text-green-400 font-semibold">● Connected — {form.serverName || 'server'}</span>
          <span className="text-xs text-gray-500">{tools.length} tools available</span>
          <button
            onClick={handleDisconnect}
            className="ml-auto px-4 py-1.5 rounded-lg border border-red-800 text-red-400 hover:bg-red-900/30 text-sm transition-colors"
          >
            Disconnect
          </button>
        </div>
      )}

      {/* Tool caller */}
      {sessionId && tools.length > 0 && (
        <div className="bg-[#12121a] border border-gray-800 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-semibold text-gray-300">Call a Tool</h2>
          <div className="flex gap-2">
            <select
              className="w-48 bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none"
              value={manualTool}
              onChange={e => setManualTool(e.target.value)}
            >
              <option value="">Select tool</option>
              {tools.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            <button
              onClick={handleCall}
              disabled={!manualTool}
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-semibold"
            >
              Send
            </button>
          </div>
          <textarea
            className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm font-mono text-gray-200 focus:outline-none focus:border-indigo-500 h-24 resize-none"
            value={manualInput}
            onChange={e => setManualInput(e.target.value)}
            placeholder="{}"
          />
        </div>
      )}

      {/* Pending HITL approvals */}
      {pending.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-yellow-400">Awaiting Approval ({pending.length})</h2>
          {pending.map(call => (
            <ToolCallCard
              key={call.callId}
              call={call}
              onApprove={() => handleApprove(call.callId)}
              onDeny={() => handleDeny(call.callId)}
            />
          ))}
        </div>
      )}

      {/* Call history */}
      {history.length > 0 && (
        <div ref={historyRef} className="space-y-2">
          <h2 className="text-sm font-semibold text-gray-400">Call History</h2>
          {history.slice(0, 30).map((r, i) => (
            <div key={i} className="bg-[#12121a] border border-gray-800 rounded-lg px-4 py-3 text-sm">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-mono text-indigo-300">{r.toolName}</span>
                <span className={`text-xs font-semibold uppercase ${r.decision === 'approved' ? 'text-green-400' : 'text-red-400'}`}>
                  {r.decision}
                </span>
                <span className="ml-auto text-xs text-gray-600">{new Date(r.ts).toLocaleTimeString()}</span>
              </div>
              {r.outputJson && (
                <pre className="text-xs text-gray-500 font-mono truncate">{r.outputJson.slice(0, 120)}</pre>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
