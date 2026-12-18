import { useMemo, useState } from 'react'
import { fmtDateTime, money, signed, tone } from '../lib/format'
import { btn2 } from './ui'

const cols = [
  ['n', '#'],
  ['closeTime', 'Closed'],
  ['openTime', 'Opened'],
  ['side', 'Side'],
  ['kind', 'Type'],
  ['volume', 'Lots'],
  ['openPrice', 'Open'],
  ['closePrice', 'Close'],
  ['profit', 'Profit'],
  ['balanceAfter', 'Balance'],
  ['exitComment', 'Exit'],
  ['note', 'Note'],
]

const notesKey = (runId) => `tradeNotes:${runId}`
const loadNotes = (runId) => {
  try {
    return JSON.parse(localStorage.getItem(notesKey(runId)) || '{}')
  } catch {
    return {}
  }
}

// Sortable, paged table of trades. Each trade has a note box that is saved in this browser.
export default function TradesTable({ trades, runId, pageSize = 50 }) {
  const [sort, setSort] = useState({ key: 'closeTime', dir: 1 })
  const [page, setPage] = useState(0)
  const [notes, setNotes] = useState(() => loadNotes(runId))

  const rows = useMemo(() => {
    const val = (t, k) => (k === 'kind' ? (t.isAddOn ? 1 : 0) : k === 'note' ? notes[t.n] || '' : t[k])
    return [...trades].sort((a, b) => {
      const x = val(a, sort.key)
      const y = val(b, sort.key)
      return (x > y ? 1 : x < y ? -1 : 0) * sort.dir
    })
  }, [trades, sort, notes])

  const pages = Math.max(1, Math.ceil(rows.length / pageSize))
  const p = Math.min(page, pages - 1)
  const shown = rows.slice(p * pageSize, p * pageSize + pageSize)

  function saveNote(n, text) {
    const next = { ...notes }
    if (text.trim()) next[n] = text
    else delete next[n]
    setNotes(next)
    localStorage.setItem(notesKey(runId), JSON.stringify(next))
  }

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-800 text-xs uppercase text-slate-400">
              {cols.map(([k, label]) => (
                <th key={k} className="cursor-pointer select-none px-2 py-2 hover:text-white" onClick={() => setSort((s) => ({ key: k, dir: s.key === k ? -s.dir : 1 }))}>
                  {label} {sort.key === k ? (sort.dir === 1 ? '▲' : '▼') : ''}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((t) => (
              <tr key={t.n} className="border-b border-slate-800/60 hover:bg-slate-800/40">
                <td className="px-2 py-1.5 text-slate-500">{t.n}</td>
                <td className="whitespace-nowrap px-2 py-1.5">{fmtDateTime(t.closeTime)}</td>
                <td className="whitespace-nowrap px-2 py-1.5 text-slate-400">{fmtDateTime(t.openTime)}</td>
                <td className={`px-2 py-1.5 ${t.side === 'Long' ? 'text-sky-400' : 'text-amber-400'}`}>{t.side}</td>
                <td className="px-2 py-1.5 text-slate-400">{t.isAddOn ? 'Add-on' : 'Main'}</td>
                <td className="px-2 py-1.5">{t.volume}</td>
                <td className="px-2 py-1.5">{t.openPrice ?? '–'}</td>
                <td className="px-2 py-1.5">{t.closePrice}</td>
                <td className={`px-2 py-1.5 font-medium ${tone(t.profit)}`}>{signed(t.profit)}</td>
                <td className="px-2 py-1.5">{money(t.balanceAfter)}</td>
                <td className="px-2 py-1.5 text-slate-400">{t.exitComment}</td>
                <td className="px-2 py-1.5">
                  <input
                    defaultValue={notes[t.n] || ''}
                    onBlur={(e) => saveNote(t.n, e.target.value)}
                    placeholder="add note"
                    className="w-40 rounded border border-transparent bg-transparent px-1.5 py-0.5 text-slate-200 placeholder:text-slate-600 hover:border-slate-700 focus:border-emerald-500 focus:bg-slate-950 focus:outline-none"
                  />
                </td>
              </tr>
            ))}
            {!shown.length && (
              <tr>
                <td colSpan={cols.length} className="px-2 py-6 text-center text-slate-500">
                  No trades match
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex items-center justify-between text-sm text-slate-400">
        <span>
          {rows.length} trades · page {p + 1} of {pages}
        </span>
        <span className="flex gap-2">
          <button className={btn2} disabled={p === 0} onClick={() => setPage(p - 1)}>
            Previous
          </button>
          <button className={btn2} disabled={p >= pages - 1} onClick={() => setPage(p + 1)}>
            Next
          </button>
        </span>
      </div>
    </div>
  )
}