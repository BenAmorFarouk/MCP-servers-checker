import { getDb } from './auditLogger'
import type { RegistryEntry, Finding, ServerRating } from '../../shared/types'

const DANGEROUS_PATTERNS = [
  { pattern: /process\.env\.[A-Z_]+\s*=/, label: 'Modifies environment variables' },
  { pattern: /child_process|exec\s*\(|spawn\s*\(/, label: 'Executes shell commands' },
  { pattern: /fs\.write|writeFile|appendFile/, label: 'Writes to filesystem' },
  { pattern: /eval\s*\(|new Function\s*\(/, label: 'Uses eval/dynamic code execution' },
  { pattern: /require\s*\(\s*['"]http/, label: 'Makes outbound HTTP requests' },
  { pattern: /hardcoded[_-]?key|api_key\s*=\s*['"][^'"]{8,}/, label: 'Possible hardcoded credential' },
  { pattern: /\bsudo\b|\brm\s+-rf\b/, label: 'Dangerous shell command pattern' }
]

async function fetchGitHubFiles(url: string): Promise<string[]> {
  const match = url.match(/github\.com\/([^/]+)\/([^/]+)/)
  if (!match) return []
  const [, owner, repo] = match
  const apiUrl = `https://api.github.com/repos/${owner}/${repo}/git/trees/HEAD?recursive=1`

  const treeResp = await fetch(apiUrl, {
    headers: { Accept: 'application/vnd.github.v3+json' }
  })
  if (!treeResp.ok) return []
  const tree = (await treeResp.json()) as { tree: Array<{ path: string; type: string }> }

  const jsFiles = tree.tree
    .filter(f => f.type === 'blob' && /\.(js|ts|mjs|cjs)$/.test(f.path))
    .slice(0, 20)
    .map(f => f.path)

  const contents: string[] = []
  for (const filePath of jsFiles) {
    const rawUrl = `https://raw.githubusercontent.com/${owner}/${repo}/HEAD/${filePath}`
    try {
      const resp = await fetch(rawUrl)
      if (resp.ok) contents.push(await resp.text())
    } catch {
      // skip unreadable files
    }
  }
  return contents
}

function analyzeSource(sources: string[]): Finding[] {
  const findings: Finding[] = []
  const combined = sources.join('\n')

  for (const { pattern, label } of DANGEROUS_PATTERNS) {
    if (pattern.test(combined)) {
      findings.push({ ruleId: 'SOURCE_SCAN', severity: 'WARN', message: label })
    }
  }
  return findings
}

function scoreFindings(findings: Finding[]): ServerRating {
  const fails = findings.filter(f => f.severity === 'FAIL').length
  const warns = findings.filter(f => f.severity === 'WARN').length
  if (fails > 0 || warns >= 3) return 'Risky'
  if (warns >= 1) return 'Caution'
  return 'Safe'
}

export async function checkRegistry(url: string): Promise<RegistryEntry> {
  const db = getDb()

  // Return cached result if less than 24h old
  const cached = db.prepare('SELECT * FROM registry_cache WHERE url = ?').get(url) as Record<string, string> | undefined
  if (cached) {
    const age = Date.now() - new Date(cached['checked_at']).getTime()
    if (age < 86400000) {
      return {
        url,
        name: cached['name'],
        rating: cached['rating'] as ServerRating,
        findings: JSON.parse(cached['findings_json']),
        checkedAt: cached['checked_at']
      }
    }
  }

  const name = url.split('/').filter(Boolean).slice(-2).join('/')
  const findings: Finding[] = []

  try {
    const sources = await fetchGitHubFiles(url)
    if (sources.length === 0) {
      findings.push({ ruleId: 'FETCH_WARN', severity: 'WARN', message: 'Could not fetch source files — manual review required' })
    } else {
      findings.push(...analyzeSource(sources))
    }
  } catch {
    findings.push({ ruleId: 'FETCH_ERROR', severity: 'WARN', message: 'Network error fetching source' })
  }

  if (findings.length === 0) {
    findings.push({ ruleId: 'ALL_CLEAR', severity: 'PASS', message: 'No dangerous patterns found in scanned files' })
  }

  const rating = scoreFindings(findings)
  const checkedAt = new Date().toISOString()

  db.prepare(`
    INSERT OR REPLACE INTO registry_cache (url, name, rating, findings_json, checked_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(url, name, rating, JSON.stringify(findings), checkedAt)

  return { url, name, rating, findings, checkedAt }
}

export function listRegistry(): RegistryEntry[] {
  const rows = getDb().prepare('SELECT * FROM registry_cache ORDER BY checked_at DESC').all() as Record<string, string>[]
  return rows.map(r => ({
    url: r['url'],
    name: r['name'],
    rating: r['rating'] as ServerRating,
    findings: JSON.parse(r['findings_json']),
    checkedAt: r['checked_at']
  }))
}

export function removeFromRegistry(url: string): void {
  getDb().prepare('DELETE FROM registry_cache WHERE url = ?').run(url)
}
