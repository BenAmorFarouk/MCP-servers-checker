import { useEffect, useState } from 'react'

interface Stats {
  total: number
  approved: number
  denied: number
  sandbox: number
}

function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="bg-[#1a1a2e] border border-gray-800 rounded-xl p-5">
      <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">{label}</p>
      <p className={`text-3xl font-bold ${color}`}>{value}</p>
    </div>
  )
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats>({ total: 0, approved: 0, denied: 0, sandbox: 0 })

  useEffect(() => {
    window.api.logStats().then(setStats).catch(() => null)
    const id = setInterval(() => {
      window.api.logStats().then(setStats).catch(() => null)
    }, 5000)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="p-8 max-w-4xl">
      <h1 className="text-2xl font-bold text-white mb-1">Dashboard</h1>
      <p className="text-gray-500 text-sm mb-8">MCP server governance overview</p>

      <div className="grid grid-cols-2 gap-4 mb-10">
        <StatCard label="Total Tool Calls" value={stats.total} color="text-white" />
        <StatCard label="Approved" value={stats.approved} color="text-green-400" />
        <StatCard label="Denied" value={stats.denied} color="text-red-400" />
        <StatCard label="Sandbox Calls" value={stats.sandbox} color="text-indigo-400" />
      </div>

      <div className="bg-[#1a1a2e] border border-gray-800 rounded-xl p-6">
        <h2 className="text-sm font-semibold text-gray-300 mb-4">Best Practice Checklist</h2>
        <ul className="space-y-2 text-sm">
          {[
            ['Audit config files before connecting', 'Static Audit'],
            ['Vet public servers before use', 'Catalog Checker'],
            ['Require HITL approval on tool calls', 'Runtime Monitor'],
            ['Log all tool usage for compliance', 'Audit Log'],
            ['Test in sandbox before production', 'Sandbox']
          ].map(([desc, page]) => (
            <li key={desc} className="flex items-center gap-3 text-gray-400">
              <span className="text-green-400">✓</span>
              <span>{desc}</span>
              <span className="ml-auto text-xs text-gray-600">{page}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
