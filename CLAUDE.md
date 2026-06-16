# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev       # Start Electron app with hot-reload (renderer + main)
npm run build     # Compile all three targets (main, preload, renderer) via electron-vite
npm run preview   # Preview the built renderer in Electron
npm run package   # Package into a native installer via electron-builder
```

There are no tests or linter configured yet.

## Architecture

This is a three-process Electron app bundled by **electron-vite**. The three build targets are:

- **`src/main/`** — Node.js main process. Owns all privileged operations: file I/O, SQLite, MCP SDK client/server, IPC registration.
- **`src/preload/index.ts`** — Runs in a sandboxed context with access to both Node APIs and the renderer DOM. Exposes the entire `window.api` surface to the renderer via `contextBridge`. This is the only bridge between main and renderer — `nodeIntegration` is off.
- **`src/renderer/`** — React + Tailwind SPA. Communicates exclusively through `window.api` (typed via `src/renderer/env.d.ts` → `API` type from preload).

**Shared types** live in `src/shared/types.ts` and are imported by both main and renderer. Never import main-process modules (electron, fs, better-sqlite3) from the renderer.

### Main process service layer

Each feature has a service file and a matching IPC handler file that wires it to the renderer:

| Service | IPC file | IPC channel prefix |
|---|---|---|
| `services/staticAuditor.ts` | `ipc/audit.ipc.ts` | `audit:` |
| `services/registryChecker.ts` | `ipc/registry.ipc.ts` | `registry:` |
| `services/runtimeMonitor.ts` | `ipc/monitor.ipc.ts` | `monitor:` |
| `services/auditLogger.ts` | `ipc/logger.ipc.ts` | `log:` |
| `services/sandboxServer.ts` | `ipc/sandbox.ipc.ts` | `sandbox:` |

All IPC handlers use `ipcMain.handle` (request/response). The monitor additionally pushes events to the renderer via `webContents.send` on three channels: `monitor:pending-call`, `monitor:call-result`, and `monitor:alert`. The renderer subscribes to these in `useEffect` and must return the cleanup unsubscribe function.

### HITL approval flow (runtime monitor)

The key design: `callTool()` in `runtimeMonitor.ts` **suspends** inside a `Promise` until the renderer calls `monitor:resolve`. The pending call is held in an in-memory `Map<callId, {resolve}>`. The renderer shows a `ToolCallCard`, the user clicks Approve/Deny, which invokes `monitorResolve(callId, bool)` → IPC → `resolvePendingCall()` → unblocks the promise → either forwards to the real MCP server or logs as denied.

### Audit database

`auditLogger.ts` owns a module-level `db` singleton initialized once at app startup via `initDb()`. It is written synchronously (better-sqlite3 is sync-only). The database is stored at `app.getPath('userData')/audit.db`. Two tables: `tool_calls` (all HITL + sandbox call records) and `registry_cache` (catalog checker results with 24h TTL).

### Sandbox server

`sandboxServer.ts` starts an HTTP server on a random port using Node's `http` module with an SSE transport from the MCP SDK. Mock tools are held in a module-level array and registered dynamically via `setMockTools()`. Calling a sandbox tool skips the HITL flow and logs directly with `decision: 'sandbox'`.
