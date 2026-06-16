import Database from 'better-sqlite3'
import { app } from 'electron'
import { join } from 'path'
import type { ToolCallRecord, LogQuery } from '../../shared/types'

let db: Database.Database

export function initDb(): void {
  const dbPath = join(app.getPath('userData'), 'audit.db')
  db = new Database(dbPath)
  db.pragma('journal_mode = WAL')
  db.exec(`
    CREATE TABLE IF NOT EXISTS tool_calls (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ts TEXT NOT NULL,
      server_name TEXT NOT NULL,
      tool_name TEXT NOT NULL,
      input_json TEXT,
      output_json TEXT,
      decision TEXT CHECK(decision IN ('approved','denied','sandbox','pending')) NOT NULL,
      session_id TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS registry_cache (
      url TEXT PRIMARY KEY,
      name TEXT,
      rating TEXT,
      findings_json TEXT,
      checked_at TEXT
    );
  `)
}

export function logToolCall(record: Omit<ToolCallRecord, 'id'>): number {
  const stmt = db.prepare(`
    INSERT INTO tool_calls (ts, server_name, tool_name, input_json, output_json, decision, session_id)
    VALUES (@ts, @serverName, @toolName, @inputJson, @outputJson, @decision, @sessionId)
  `)
  const result = stmt.run({
    ts: record.ts,
    serverName: record.serverName,
    toolName: record.toolName,
    inputJson: record.inputJson,
    outputJson: record.outputJson ?? null,
    decision: record.decision,
    sessionId: record.sessionId
  })
  return result.lastInsertRowid as number
}

export function updateToolCallDecision(id: number, decision: string, outputJson: string | null): void {
  db.prepare('UPDATE tool_calls SET decision = ?, output_json = ? WHERE id = ?')
    .run(decision, outputJson, id)
}

export function queryLogs(query: LogQuery): ToolCallRecord[] {
  const conditions: string[] = []
  const params: unknown[] = []

  if (query.serverName) { conditions.push('server_name = ?'); params.push(query.serverName) }
  if (query.toolName) { conditions.push('tool_name LIKE ?'); params.push(`%${query.toolName}%`) }
  if (query.decision) { conditions.push('decision = ?'); params.push(query.decision) }
  if (query.from) { conditions.push('ts >= ?'); params.push(query.from) }
  if (query.to) { conditions.push('ts <= ?'); params.push(query.to) }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  const limit = query.limit ?? 500
  const rows = db.prepare(`SELECT * FROM tool_calls ${where} ORDER BY ts DESC LIMIT ?`).all(...params, limit)

  return rows.map((r: Record<string, unknown>) => ({
    id: r['id'] as number,
    ts: r['ts'] as string,
    serverName: r['server_name'] as string,
    toolName: r['tool_name'] as string,
    inputJson: r['input_json'] as string,
    outputJson: r['output_json'] as string | null,
    decision: r['decision'] as ToolCallRecord['decision'],
    sessionId: r['session_id'] as string
  }))
}

export function getStats(): { total: number; approved: number; denied: number; sandbox: number } {
  const row = db.prepare(`
    SELECT
      COUNT(*) as total,
      SUM(CASE WHEN decision='approved' THEN 1 ELSE 0 END) as approved,
      SUM(CASE WHEN decision='denied' THEN 1 ELSE 0 END) as denied,
      SUM(CASE WHEN decision='sandbox' THEN 1 ELSE 0 END) as sandbox
    FROM tool_calls
  `).get() as Record<string, number>
  return { total: row['total'], approved: row['approved'], denied: row['denied'], sandbox: row['sandbox'] }
}

export function exportLogs(format: 'json' | 'csv'): string {
  const rows = queryLogs({ limit: 100000 })
  if (format === 'json') return JSON.stringify(rows, null, 2)
  const header = 'id,ts,serverName,toolName,decision,sessionId,inputJson,outputJson'
  const lines = rows.map(r =>
    [r.id, r.ts, r.serverName, r.toolName, r.decision, r.sessionId,
      JSON.stringify(r.inputJson), JSON.stringify(r.outputJson ?? '')].join(',')
  )
  return [header, ...lines].join('\n')
}

export function getDb(): Database.Database { return db }
