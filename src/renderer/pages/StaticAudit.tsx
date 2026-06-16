import { useState } from 'react'
import type { AuditResult } from '../../shared/types'
import RuleBadge from '../components/RuleBadge'

export default function StaticAudit() {
  const [result, setResult] = useState<AuditResult | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleScan() {
    setLoading(true)
    try {
      const res = await window.api.auditScan()
      if (res) setResult(res)
    } finally {
      setLoading(false)
    }
  }

  const failCount = result?.findings.filter(f => f.severity === 'FAIL').length ?? 0
  const warnCount = result?.findings.filter(f => f.severity === 'WARN').length ?? 0
  const passCount = result?.findings.filter(f => f.severity === 'PASS').length ?? 0

  return (
    <div className="p-8 max-w-3xl">
      <h1 className="text-2xl font-bold text-white mb-1">Static Audit</h1>
      <p className="text-gray-500 text-sm mb-8">
        Parse a Claude Desktop or MCP config file and check it against security best practices.
      </p>

      <button
        onClick={handleScan}
        disabled={loading}
        className="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-sm transition-colors mb-8"
      >
        {loading ? 'Scanning…' : 'Browse & Scan Config File'}
      </button>

      {result && (
        <div className="space-y-4">
          <div className="flex items-center gap-3 text-sm text-gray-400">
            <span className="font-mono text-xs bg-gray-900 px-2 py-1 rounded">{result.filePath}</span>
            <span className="text-red-400 font-semibold">{failCount} FAIL</span>
            <span className="text-yellow-400 font-semibold">{warnCount} WARN</span>
            <span className="text-green-400 font-semibold">{passCount} PASS</span>
          </div>

          <div className="bg-[#12121a] border border-gray-800 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-800 text-xs text-gray-500 uppercase tracking-wide">
                  <th className="text-left py-3 px-4 font-medium">Rule</th>
                  <th className="text-left py-3 px-4 font-medium">Severity</th>
                  <th className="text-left py-3 px-4 font-medium">Message</th>
                </tr>
              </thead>
              <tbody>
                {result.findings.map((f, i) => (
                  <tr key={i} className="border-b border-gray-900 last:border-0">
                    <td className="py-3 px-4 font-mono text-xs text-gray-400">{f.ruleId}</td>
                    <td className="py-3 px-4"><RuleBadge severity={f.severity} /></td>
                    <td className="py-3 px-4 text-gray-300">
                      {f.message}
                      {f.detail && (
                        <p className="text-xs text-gray-500 font-mono mt-0.5">{f.detail}</p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
