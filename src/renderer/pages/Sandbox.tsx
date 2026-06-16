import { useState } from 'react'
import type { MockTool } from '../../shared/types'

const DEFAULT_SCHEMA = `{
  "type": "object",
  "properties": {
    "message": { "type": "string" }
  },
  "required": ["message"]
}`

const DEFAULT_RESPONSE = `{ "result": "hello from sandbox" }`

export default function Sandbox() {
  const [tools, setTools] = useState<MockTool[]>([])
  const [newName, setNewName] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const [newSchema, setNewSchema] = useState(DEFAULT_SCHEMA)
  const [newResponse, setNewResponse] = useState(DEFAULT_RESPONSE)
  const [schemaErr, setSchemaErr] = useState('')
  const [respErr, setRespErr] = useState('')
  const [started, setStarted] = useState(false)
  const [callTool, setCallTool] = useState('')
  const [callInput, setCallInput] = useState('{}')
  const [callResult, setCallResult] = useState<unknown>(null)
  const [callError, setCallError] = useState('')

  function handleAddTool() {
    setSchemaErr('')
    setRespErr('')
    let schema, response
    try { schema = JSON.parse(newSchema) } catch { setSchemaErr('Invalid JSON'); return }
    try { response = JSON.parse(newResponse) } catch { setRespErr('Invalid JSON'); return }
    const tool: MockTool = { name: newName, description: newDesc, inputSchema: schema, mockResponse: response }
    const updated = [...tools.filter(t => t.name !== newName), tool]
    setTools(updated)
    if (started) window.api.sandboxSetTools(updated)
    setNewName('')
    setNewDesc('')
    setNewSchema(DEFAULT_SCHEMA)
    setNewResponse(DEFAULT_RESPONSE)
  }

  function handleRemoveTool(name: string) {
    const updated = tools.filter(t => t.name !== name)
    setTools(updated)
    if (started) window.api.sandboxSetTools(updated)
  }

  async function handleStart() {
    await window.api.sandboxStart()
    await window.api.sandboxSetTools(tools)
    setStarted(true)
  }

  async function handleStop() {
    await window.api.sandboxStop()
    setStarted(false)
    setCallResult(null)
  }

  async function handleCall() {
    setCallError('')
    setCallResult(null)
    try {
      const input = JSON.parse(callInput)
      const result = await window.api.sandboxCallTool(callTool, input)
      setCallResult(result)
    } catch (err) {
      setCallError(String(err))
    }
  }

  return (
    <div className="p-8 max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">Sandbox</h1>
        <p className="text-gray-500 text-sm">Define mock MCP tools and test calls in a safe, isolated environment.</p>
      </div>

      {/* Add tool form */}
      <div className="bg-[#12121a] border border-gray-800 rounded-xl p-6 space-y-4">
        <h2 className="text-sm font-semibold text-gray-300">Add Mock Tool</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-gray-500 mb-1 block">Tool Name</label>
            <input
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm font-mono text-gray-200 focus:outline-none focus:border-indigo-500"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              placeholder="echo"
            />
          </div>
          <div>
            <label className="text-xs text-gray-500 mb-1 block">Description</label>
            <input
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-indigo-500"
              value={newDesc}
              onChange={e => setNewDesc(e.target.value)}
              placeholder="Echoes a message back"
            />
          </div>
          <div>
            <label className="text-xs text-gray-500 mb-1 block">Input Schema (JSON)</label>
            <textarea
              className={`w-full bg-gray-900 border rounded-lg px-3 py-2 text-xs font-mono text-gray-200 focus:outline-none h-28 resize-none ${schemaErr ? 'border-red-600' : 'border-gray-700 focus:border-indigo-500'}`}
              value={newSchema}
              onChange={e => setNewSchema(e.target.value)}
            />
            {schemaErr && <p className="text-red-400 text-xs mt-0.5">{schemaErr}</p>}
          </div>
          <div>
            <label className="text-xs text-gray-500 mb-1 block">Mock Response (JSON)</label>
            <textarea
              className={`w-full bg-gray-900 border rounded-lg px-3 py-2 text-xs font-mono text-gray-200 focus:outline-none h-28 resize-none ${respErr ? 'border-red-600' : 'border-gray-700 focus:border-indigo-500'}`}
              value={newResponse}
              onChange={e => setNewResponse(e.target.value)}
            />
            {respErr && <p className="text-red-400 text-xs mt-0.5">{respErr}</p>}
          </div>
        </div>
        <button
          onClick={handleAddTool}
          disabled={!newName.trim()}
          className="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-sm transition-colors"
        >
          Add Tool
        </button>
      </div>

      {/* Defined tools */}
      {tools.length > 0 && (
        <div className="bg-[#12121a] border border-gray-800 rounded-xl p-5 space-y-2">
          <h2 className="text-sm font-semibold text-gray-300 mb-3">Defined Tools ({tools.length})</h2>
          {tools.map(t => (
            <div key={t.name} className="flex items-center justify-between bg-gray-900 rounded-lg px-4 py-2.5">
              <div>
                <span className="font-mono text-indigo-300 text-sm">{t.name}</span>
                <span className="text-gray-500 text-xs ml-3">{t.description}</span>
              </div>
              <button
                onClick={() => handleRemoveTool(t.name)}
                className="text-gray-600 hover:text-red-400 text-xs transition-colors"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Start/stop sandbox */}
      <div className="flex gap-3 items-center">
        {!started ? (
          <button
            onClick={handleStart}
            disabled={tools.length === 0}
            className="px-5 py-2.5 rounded-lg bg-green-700 hover:bg-green-600 disabled:opacity-50 text-white font-semibold text-sm transition-colors"
          >
            Start Sandbox
          </button>
        ) : (
          <>
            <span className="text-green-400 text-sm font-semibold">● Sandbox Running</span>
            <button
              onClick={handleStop}
              className="px-4 py-2 rounded-lg border border-red-800 text-red-400 hover:bg-red-900/30 text-sm transition-colors"
            >
              Stop
            </button>
          </>
        )}
      </div>

      {/* Test call panel */}
      {started && (
        <div className="bg-[#12121a] border border-indigo-900 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-semibold text-indigo-300">Test a Tool Call</h2>
          <div className="flex gap-2">
            <select
              className="w-48 bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none"
              value={callTool}
              onChange={e => setCallTool(e.target.value)}
            >
              <option value="">Select tool</option>
              {tools.map(t => <option key={t.name} value={t.name}>{t.name}</option>)}
            </select>
            <button
              onClick={handleCall}
              disabled={!callTool}
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-semibold"
            >
              Call
            </button>
          </div>
          <textarea
            className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm font-mono text-gray-200 focus:outline-none h-20 resize-none"
            value={callInput}
            onChange={e => setCallInput(e.target.value)}
            placeholder="{}"
          />
          {callError && <p className="text-red-400 text-sm">{callError}</p>}
          {callResult !== null && (
            <div>
              <p className="text-xs text-gray-500 mb-1">Response</p>
              <pre className="bg-gray-900 rounded-lg p-3 text-xs font-mono text-green-300 overflow-x-auto whitespace-pre-wrap">
                {JSON.stringify(callResult, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
