import { useEffect, useState } from 'react'
import type { RegistryEntry, ServerRating } from '../../shared/types'
import RuleBadge from '../components/RuleBadge'

const ratingColor: Record<ServerRating, string> = {
  Safe: 'text-green-400 border-green-700 bg-green-900/30',
  Caution: 'text-yellow-400 border-yellow-700 bg-yellow-900/30',
  Risky: 'text-red-400 border-red-700 bg-red-900/30'
}

export default function CatalogChecker() {
  const [entries, setEntries] = useState<RegistryEntry[]>([])
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [checking, setChecking] = useState<string | null>(null)

  useEffect(() => {
    window.api.registryList().then(setEntries).catch(() => null)
  }, [])

  async function handleAdd() {
    if (!url.trim()) return
    setChecking(url.trim())
    setLoading(true)
    try {
      const entry = await window.api.registryCheck(url.trim())
      setEntries(prev => [entry, ...prev.filter(e => e.url !== entry.url)])
      setUrl('')
    } finally {
      setLoading(false)
      setChecking(null)
    }
  }

  async function handleRemove(entryUrl: string) {
    await window.api.registryRemove(entryUrl)
    setEntries(prev => prev.filter(e => e.url !== entryUrl))
  }

  return (
    <div className="p-8 max-w-4xl">
      <h1 className="text-2xl font-bold text-white mb-1">Catalog Checker</h1>
      <p className="text-gray-500 text-sm mb-8">
        Scan public MCP server GitHub repos for security risks before connecting them.
      </p>

      <div className="flex gap-2 mb-8">
        <input
          className="flex-1 bg-[#12121a] border border-gray-700 rounded-lg px-4 py-2.5 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-indigo-500"
          placeholder="https://github.com/owner/repo"
          value={url}
          onChange={e => setUrl(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleAdd()}
        />
        <button
          onClick={handleAdd}
          disabled={loading || !url.trim()}
          className="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-sm transition-colors"
        >
          {loading ? 'Checking…' : 'Check'}
        </button>
      </div>

      {checking && (
        <p className="text-indigo-400 text-sm mb-4 animate-pulse">Fetching source from {checking}…</p>
      )}

      <div className="grid gap-4">
        {entries.map(entry => (
          <div key={entry.url} className="bg-[#12121a] border border-gray-800 rounded-xl p-5">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <p className="font-semibold text-white">{entry.name}</p>
                <a
                  href="#"
                  onClick={e => { e.preventDefault() }}
                  className="text-xs text-gray-500 font-mono"
                >
                  {entry.url}
                </a>
              </div>
              <div className="flex items-center gap-2">
                <span className={`px-3 py-1 rounded-full text-xs font-bold border ${ratingColor[entry.rating]}`}>
                  {entry.rating}
                </span>
                <button
                  onClick={() => handleRemove(entry.url)}
                  className="text-gray-600 hover:text-red-400 text-xs transition-colors"
                >
                  Remove
                </button>
              </div>
            </div>
            <div className="space-y-1">
              {entry.findings.map((f, i) => (
                <div key={i} className="flex items-center gap-2 text-xs text-gray-400">
                  <RuleBadge severity={f.severity} />
                  <span>{f.message}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-600 mt-3">Checked {new Date(entry.checkedAt).toLocaleString()}</p>
          </div>
        ))}
        {entries.length === 0 && (
          <p className="text-gray-600 text-sm text-center py-16">No servers checked yet. Add a GitHub URL above.</p>
        )}
      </div>
    </div>
  )
}
