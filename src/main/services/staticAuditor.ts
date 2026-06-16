import { readFileSync } from 'fs'
import type { Finding, AuditResult, Severity } from '../../shared/types'

const CRED_PATTERNS = [
  /sk-[a-zA-Z0-9]{20,}/,
  /AIza[0-9A-Za-z\-_]{35}/,
  /Bearer\s+[a-zA-Z0-9\-._~+/]+=*/,
  /api[_-]?key\s*[:=]\s*['"][^'"]{8,}['"]/i,
  /password\s*[:=]\s*['"][^'"]{4,}['"]/i,
  /secret\s*[:=]\s*['"][^'"]{4,}['"]/i,
  /token\s*[:=]\s*['"][^'"]{8,}['"]/i
]

const ENV_VAR_PATTERN = /^\$\{[A-Z_][A-Z0-9_]*\}$/

interface McpServerEntry {
  command?: string
  args?: string[]
  env?: Record<string, string>
  [key: string]: unknown
}

interface McpConfig {
  mcpServers?: Record<string, McpServerEntry>
  [key: string]: unknown
}

function scanForCreds(value: string): boolean {
  return CRED_PATTERNS.some(p => p.test(value))
}

function flattenValues(obj: unknown): string[] {
  if (typeof obj === 'string') return [obj]
  if (Array.isArray(obj)) return obj.flatMap(flattenValues)
  if (obj && typeof obj === 'object') return Object.values(obj).flatMap(flattenValues)
  return []
}

export function auditConfig(filePath: string): AuditResult {
  let raw: string
  try {
    raw = readFileSync(filePath, 'utf-8')
  } catch {
    return {
      filePath,
      findings: [{ ruleId: 'READ_ERROR', severity: 'FAIL', message: 'Could not read file' }],
      scannedAt: new Date().toISOString()
    }
  }

  let config: McpConfig
  try {
    config = JSON.parse(raw)
  } catch {
    return {
      filePath,
      findings: [{ ruleId: 'PARSE_ERROR', severity: 'FAIL', message: 'Invalid JSON' }],
      scannedAt: new Date().toISOString()
    }
  }

  const findings: Finding[] = []
  const servers = config.mcpServers ?? {}

  for (const [name, server] of Object.entries(servers)) {
    // NO_HARDCODED_CREDS: scan all string values in args and env
    const allValues = flattenValues(server)
    for (const val of allValues) {
      if (scanForCreds(val)) {
        findings.push({
          ruleId: 'NO_HARDCODED_CREDS',
          severity: 'FAIL',
          message: `Server "${name}" appears to contain a hardcoded credential`,
          detail: val.slice(0, 40) + '...'
        })
        break
      }
    }

    // USE_ENV_VARS: env values should reference ${ } variables
    if (server.env) {
      for (const [k, v] of Object.entries(server.env)) {
        if (typeof v === 'string' && v.length > 0 && !ENV_VAR_PATTERN.test(v)) {
          findings.push({
            ruleId: 'USE_ENV_VARS',
            severity: 'WARN',
            message: `Server "${name}" env var "${k}" is a literal string, not an env reference`,
            detail: `Use \${${k}} instead of hardcoding the value`
          })
        }
      }
    }

    // READ_ONLY_MODE: filesystem and DB servers should have --read-only or readOnly flag
    const isDataServer = (server.command ?? '').match(/postgres|sqlite|mysql|mongo|filesystem/i) ||
      (server.args ?? []).some(a => /database|db|file|fs/i.test(a))
    if (isDataServer) {
      const hasReadOnly = (server.args ?? []).some(a => /read.?only|readonly/i.test(a))
      if (!hasReadOnly && !server['readOnly']) {
        findings.push({
          ruleId: 'READ_ONLY_MODE',
          severity: 'WARN',
          message: `Server "${name}" looks like a data server but has no read-only flag`,
          detail: 'Add --read-only arg or set readOnly: true to prevent accidental writes'
        })
      }
    }

    // SCOPED_ACCESS: wide wildcard access patterns
    const allArgs = (server.args ?? []).join(' ')
    if (/\*|--all|--global|--no-scope/i.test(allArgs)) {
      findings.push({
        ruleId: 'SCOPED_ACCESS',
        severity: 'WARN',
        message: `Server "${name}" may have wide/unscoped access (wildcard or --all flag found)`,
        detail: allArgs
      })
    }

    // UNVERIFIED_PUBLIC: non-localhost URLs
    const urlValue = (server as { url?: string }).url
    if (urlValue && !/localhost|127\.0\.0\.1|0\.0\.0\.0/.test(urlValue)) {
      findings.push({
        ruleId: 'UNVERIFIED_PUBLIC',
        severity: 'WARN',
        message: `Server "${name}" connects to a public endpoint: ${urlValue}`,
        detail: 'Verify this is an approved, governed server before use in production'
      })
    }
  }

  if (findings.length === 0) {
    findings.push({ ruleId: 'ALL_CLEAR', severity: 'PASS', message: 'No issues found' })
  }

  return { filePath, findings, scannedAt: new Date().toISOString() }
}
