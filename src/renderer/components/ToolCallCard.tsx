import type { PendingToolCall } from '../../shared/types'

interface Props {
  call: PendingToolCall
  onApprove: () => void
  onDeny: () => void
}

export default function ToolCallCard({ call, onApprove, onDeny }: Props) {
  return (
    <div className="bg-[#1a1a2e] border border-indigo-800 rounded-xl p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs text-gray-500 uppercase tracking-wide">Pending Tool Call</p>
          <p className="font-mono font-bold text-indigo-300 mt-0.5">{call.serverName} → {call.toolName}</p>
        </div>
        <span className="text-xs bg-yellow-900/50 text-yellow-400 border border-yellow-700 px-2 py-0.5 rounded">
          AWAITING APPROVAL
        </span>
      </div>

      <div>
        <p className="text-xs text-gray-500 mb-1">Input</p>
        <pre className="bg-[#0f0f18] rounded p-3 text-xs font-mono text-gray-300 overflow-x-auto whitespace-pre-wrap">
          {JSON.stringify(call.input, null, 2)}
        </pre>
      </div>

      <div className="flex gap-2 pt-1">
        <button
          onClick={onApprove}
          className="flex-1 py-2 rounded-lg bg-green-700 hover:bg-green-600 text-white font-semibold text-sm transition-colors"
        >
          Approve
        </button>
        <button
          onClick={onDeny}
          className="flex-1 py-2 rounded-lg bg-red-800 hover:bg-red-700 text-white font-semibold text-sm transition-colors"
        >
          Deny
        </button>
      </div>
    </div>
  )
}
