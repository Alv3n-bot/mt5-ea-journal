import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useRuns } from './lib/RunsContext'

const links = [
  ['/', 'Dashboard'],
  ['/years', 'Years & months'],
  ['/trades', 'Trades'],
  ['/streaks', 'Streaks & drawdowns'],
  ['/compare', 'Compare runs'],
  ['/import', 'Runs & import'],
]

export default function Layout({ onLogout }) {
  const { current, goodRuns, currentId, setCurrentId, loading } = useRuns()
  const { pathname } = useLocation()
  const onImport = pathname.startsWith('/import')

  let body
  if (loading) body = <p className="text-slate-400">Loading reports…</p>
  else if (!current && !onImport)
    body = (
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-8 text-center">
        <p className="text-lg text-white">No backtest runs yet</p>
        <p className="mt-1 text-slate-400">Drop .xlsx reports into src/reports/ or upload one.</p>
        <Link to="/import" className="mt-4 inline-block rounded-lg bg-emerald-500 px-4 py-2 font-medium text-slate-950">
          Go to Runs & import
        </Link>
      </div>
    )
  else body = <Outlet />

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 md:flex">
      <aside className="border-b border-slate-800 bg-slate-900 p-3 md:min-h-screen md:w-56 md:shrink-0 md:border-b-0 md:border-r md:p-4">
        <div className="mb-3 text-lg font-bold text-white md:mb-6">Backtest Journal</div>
        <nav className="flex gap-1 overflow-x-auto md:flex-col">
          {links.map(([to, label]) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-lg px-3 py-2 text-sm ${
                  isActive ? 'bg-slate-800 text-white' : 'text-slate-400 hover:bg-slate-800/60 hover:text-white'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <button onClick={onLogout} className="mt-3 rounded-lg px-3 py-2 text-sm text-slate-500 hover:text-white md:mt-8">
          Log out
        </button>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="flex flex-wrap items-center gap-3 border-b border-slate-800 px-4 py-3 md:px-6">
          <span className="text-sm text-slate-400">Run:</span>
          <select
            value={currentId}
            onChange={(e) => setCurrentId(e.target.value)}
            className="max-w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-200"
          >
            {goodRuns.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
          {current && (
            <span className="text-xs text-slate-500">
              {current.stats.meta.expert} · {current.stats.meta.symbol} · {current.stats.meta.period}
            </span>
          )}
        </header>
        <main className="p-4 md:p-6">{body}</main>
      </div>
    </div>
  )
}