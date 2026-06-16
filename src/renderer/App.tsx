import { HashRouter, Routes, Route } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import Dashboard from './pages/Dashboard'
import StaticAudit from './pages/StaticAudit'
import CatalogChecker from './pages/CatalogChecker'
import RuntimeMonitor from './pages/RuntimeMonitor'
import AuditLog from './pages/AuditLog'
import Sandbox from './pages/Sandbox'

export default function App() {
  return (
    <HashRouter>
      <div className="flex h-screen overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-y-auto bg-[#0f0f13]">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/audit" element={<StaticAudit />} />
            <Route path="/catalog" element={<CatalogChecker />} />
            <Route path="/monitor" element={<RuntimeMonitor />} />
            <Route path="/log" element={<AuditLog />} />
            <Route path="/sandbox" element={<Sandbox />} />
          </Routes>
        </main>
      </div>
    </HashRouter>
  )
}
