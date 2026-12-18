import { useMemo, useState } from 'react'
import { useRuns } from '../lib/RunsContext'
import { fmtDateTime, money, pct, signed, tone } from '../lib/format'
import { btn2, Card, field, PageTitle, Stat } from '../components/ui'
import TradesTable from '../components/TradesTable'

function downloadCsv(name, trades) {
  const head = ['#', 'Closed', 'Opened', 'Side', 'Type', 'Lots', 'Open price', 'Close price', 'Profit', 'Balance', 'Entry comment', 'Exit comment']
  const lines = trades.map((t) =>
    [t.n, fmtDateTime(t.closeTime), fmtDateTime(t.openTime), t.side, t.isAddOn ? 'Add-on' : 'Main', t.volume, t.openPrice, t.closePrice, t.profit, t.balanceAfter, t.entryComment, t.exitComment]
      .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
      .join(','),
  )
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([[head.join(','), ...lines].join('\n')], { type: 'text/csv' }))
  a.download = name
  a.click()
  URL.revokeObjectURL(a.href)
}

export default function Trades() {
  const { current } = useRuns()
  const { trades, years } = current.stats
  const [year, setYear] = useState('all')
  const [side, setSide] = useState('all')
  const [kind, setKind] = useState('all')
  const [result, setResult] = useState('all')
  const [text, setText] = useState('')

  const filtered = useMemo(
    () =>
      trades.filter((t) => {
        if (year !== 'all' && t.closeTime.getFullYear() !== Number(year)) return false
        if (side !== 'all' && t.side !== side) return false
        if (kind === 'main' && t.isAddOn) return false
        if (kind === 'add' && !t.isAddOn) return false
        if (result === 'win' && !(t.profit > 0)) return false
        if (result === 'loss' && !(t.profit < 0)) return false
        if (result === 'be' && t.profit !== 0) return false
        if (text && !`${t.entryComment} ${t.exitComment}`.toLowerCase().includes(text.toLowerCase())) return false
        return true
      }),
    [trades, year, side, kind, result, text],
  )

  const net = filtered.reduce((a, t) => a + t.profit, 0)
  const wins = filtered.filter((t) => t.profit >= 0).length

  return (
    <div className="space-y-4">
      <PageTitle right={<button className={btn2} onClick={() => downloadCsv(`${current.name}-trades.csv`, filtered)}>Download CSV</button>}>Trades</PageTitle>

      <Card>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <select className={field} value={year} onChange={(e) => setYear(e.target.value)}>
            <option value="all">All years</option>
            {years.map((y) => (
              <option key={y.year} value={y.year}>
                {y.year}
              </option>
            ))}
          </select>
          <select className={field} value={side} onChange={(e) => setSide(e.target.value)}>
            <option value="all">Long and short</option>
            <option value="Long">Long only</option>
            <option value="Short">Short only</option>
          </select>
          <select className={field} value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="all">Main and add-on</option>
            <option value="main">Main entries only</option>
            <option value="add">Add-ons only</option>
          </select>
          <select className={field} value={result} onChange={(e) => setResult(e.target.value)}>
            <option value="all">Any result</option>
            <option value="win">Winners (above 0)</option>
            <option value="loss">Losers</option>
            <option value="be">Closed at 0</option>
          </select>
          <input className={`${field} w-56`} placeholder="Search comment (e.g. tp, sl, ADD)" value={text} onChange={(e) => setText(e.target.value)} />
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Trades shown" value={filtered.length} />
        <Stat label="Net profit" value={signed(net)} color={tone(net)} />
        <Stat label="Win rate" value={filtered.length ? pct((wins / filtered.length) * 100, 1) : '–'} />
        <Stat label="Average trade" value={filtered.length ? money(net / filtered.length) : '–'} />
      </div>

      <Card>
        <TradesTable key={`${current.id}-${year}-${side}-${kind}-${result}-${text}`} trades={filtered} runId={current.id} />
      </Card>
    </div>
  )
}