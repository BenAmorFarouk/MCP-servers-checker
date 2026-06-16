import type { ToolCallRecord } from '../../shared/types'

const decisionStyle: Record<string, string> = {
  approved: 'text-green-400',
  denied: 'text-red-400',
  sandbox: 'text-indigo-400',
  pending: 'text-yellow-400'
}

interface Props {
  records: ToolCallRecord[]
}

export default function LogTable({ records }: Props) {
  if (records.length === 0) {
    return <p className="text-gray-500 text-sm text-center py-10">No records match the current filters.</p>
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="text-left text-xs text-gray-500 border-b border-gray-800">
            <th className="py-2 pr-4 font-medium">Time</th>
            <th className="py-2 pr-4 font-medium">Server</th>
            <th className="py-2 pr-4 font-medium">Tool</th>
            <th className="py-2 pr-4 font-medium">Decision</th>
            <th className="py-2 font-medium">Input (preview)</th>
          </tr>
        </thead>
        <tbody>
          {records.map(r => (
            <tr key={r.id} className="border-b border-gray-900 hover:bg-gray-900/40 transition-colors">
              <td className="py-2 pr-4 font-mono text-xs text-gray-400 whitespace-nowrap">
                {new Date(r.ts).toLocaleString()}
              </td>
              <td className="py-2 pr-4 text-gray-300">{r.serverName}</td>
              <td className="py-2 pr-4 font-mono text-indigo-300">{r.toolName}</td>
              <td className={`py-2 pr-4 font-semibold uppercase text-xs ${decisionStyle[r.decision] ?? ''}`}>
                {r.decision}
              </td>
              <td className="py-2 font-mono text-xs text-gray-500 max-w-xs truncate">
                {r.inputJson?.slice(0, 80)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
