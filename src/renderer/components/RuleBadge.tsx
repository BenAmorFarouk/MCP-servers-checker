import type { Severity } from '../../shared/types'

const styles: Record<Severity, string> = {
  PASS: 'bg-green-900/50 text-green-400 border border-green-700',
  WARN: 'bg-yellow-900/50 text-yellow-400 border border-yellow-700',
  FAIL: 'bg-red-900/50 text-red-400 border border-red-700'
}

export default function RuleBadge({ severity }: { severity: Severity }) {
  return (
    <span className={`px-2 py-0.5 rounded text-xs font-mono font-semibold ${styles[severity]}`}>
      {severity}
    </span>
  )
}
