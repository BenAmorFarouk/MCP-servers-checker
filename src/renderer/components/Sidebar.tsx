import { NavLink } from 'react-router-dom'

const links = [
  { to: '/', label: 'Dashboard', icon: '⬡' },
  { to: '/audit', label: 'Static Audit', icon: '🔍' },
  { to: '/catalog', label: 'Catalog', icon: '📦' },
  { to: '/monitor', label: 'Monitor', icon: '📡' },
  { to: '/log', label: 'Audit Log', icon: '📋' },
  { to: '/sandbox', label: 'Sandbox', icon: '🧪' }
]

export default function Sidebar() {
  return (
    <nav className="w-52 shrink-0 bg-[#12121a] border-r border-gray-800 flex flex-col py-4">
      <div className="px-4 mb-6">
        <span className="text-indigo-400 font-bold text-lg tracking-tight">MCP Checker</span>
        <p className="text-xs text-gray-500 mt-0.5">Governance Tool</p>
      </div>
      <div className="flex flex-col gap-1 px-2">
        {links.map(({ to, label, icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${
                isActive
                  ? 'bg-indigo-600 text-white font-medium'
                  : 'text-gray-400 hover:bg-gray-800 hover:text-gray-100'
              }`
            }
          >
            <span className="w-4 text-center">{icon}</span>
            {label}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
