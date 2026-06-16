import { useEffect, useState } from 'react'
import type { ToolCallRecord, LogQuery } from '../../shared/types'
import LogTable from '../components/LogTable'

export default function AuditLog() {
  const [records, setRecords] = useState<ToolCallRecord[]>([])
  const [filters, setFilters] = useState<LogQuery>({})
  const [exporting, setExporting] = useState(false)
  const [exportPath, setExportPath] = useState<string | null>(null)

  useEffect(() => {
    load()
  }, [])

  async function load() {
    const rows = await window.api.logQuery({ ...filters, limit: 500 })
    setRecords(rows)
  }

  async function handleExport(format: 'json' | 'csv') {
    setExporting(true)
    try {
      const path = await window.api.logExport(format)
      setExportPath(path)
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-white mb-1">Audit Log</h1>
      <p className="text-gray-500 text-sm mb-8">All tool calls across sessions, searchable and exportable.</p>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <input
          className="bg-[#12121a] border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-indigo-500 w-44"
          placeholder="Server name"
          value={filters.serverName ?? ''}
          onChange={e => setFilters(f => ({ ...f, serverName: e.target.value || undefined }))}
        />
        <input
          className="bg-[#12121a] border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-indigo-500 w-44"
          placeholder="Tool name"
          value={filters.toolName ?? ''}
          onChange={e => setFilters(f => ({ ...f, toolName: e.target.value || undefined }))}
        />
        <select
          className="bg-[#12121a] border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none w-36"
          value={filters.decision ?? ''}
          onChange={e => setFilters(f => ({ ...f, decision: e.target.value || undefined }))}
        >
          <option value="">All decisions</option>
          <option value="approved">Approved</option>
          <option value="denied">Denied</option>
          <option value="sandbox">Sandbox</option>
        </select>
        <button
          onClick={load}
          className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors"
        >
          Search
        </button>
        <div className="ml-auto flex gap-2">
          <button
            onClick={() => handleExport('csv')}
            disabled={exporting}
            className="px-4 py-2 rounded-lg border border-gray-700 text-gray-300 hover:border-gray-500 text-sm transition-colors"
          >
            Export CSV
          </button>
          <button
            onClick={() => handleExport('json')}
            disabled={exporting}
            className="px-4 py-2 rounded-lg border border-gray-700 text-gray-300 hover:border-gray-500 text-sm transition-colors"
          >
            Export JSON
          </button>
        </div>
      </div>

      {exportPath && (
        <div className="mb-4 bg-green-900/30 border border-green-700 rounded-lg px-4 py-2 text-green-300 text-sm">
          Exported to: <span className="font-mono">{exportPath}</span>
        </div>
      )}

      <div className="bg-[#12121a] border border-gray-800 rounded-xl p-4">
        <p className="text-xs text-gray-600 mb-3">{records.length} records</p>
        <LogTable records={records} />
      </div>
    </div>
  )
}
