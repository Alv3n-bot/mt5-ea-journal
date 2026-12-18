import { useMemo } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useRuns } from '../lib/RunsContext'
import { fmtDate, fmtDateTime, money, pct, sample, signed, tone } from '../lib/format'
import { axis, BLUE, btn2, Card, GREEN, PageTitle, RED, Stat, tooltipStyle } from '../components/ui'
import TradesTable from '../components/TradesTable'

const FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

// runs of losing trades (profit below 0) inside a list of trades, longest first
function lossStreaks(list) {
  const out = []
  let cur = null
  for (const t of list) {
    if (t.profit < 0) {
      if (!cur) {
        cur = { count: 0, profit: 0, start: t.closeTime, end: t.closeTime }
        out.push(cur)
      }
      cur.count++
      cur.profit += t.profit
      cur.end = t.closeTime
    } else cur = null
  }
  return out.filter((s) => s.count >= 2).sort((a, b) => b.count - a.count)
}

function TradeList({ trades }) {
  return (
    <ul className="divide-y divide-slate-800 text-sm">
      {trades.map((t) => (
        <li key={t.n} className="flex items-center justify-between gap-3 py-1.5">
          <span className="text-slate-400">
            #{t.n} · {t.side} · {fmtDateTime(t.closeTime)}
          </span>
          <span className={`font-medium ${tone(t.profit)}`}>{signed(t.profit)}</span>
        </li>
      ))}
    </ul>
  )
}

export default function YearDetail() {
  const { current } = useRuns()
  const { year } = useParams()
  const [sp, setSp] = useSearchParams()
  const y = Number(year)
  const { years, trades: allTrades } = current.stats
  const data = years.find((r) => r.year === y)
  const mParam = sp.get('m')
  const m = mParam === null ? null : Number(mParam)

  const selection = useMemo(
    () => allTrades.filter((t) => t.closeTime.getFullYear() === y && (m === null || t.closeTime.getMonth() === m)),
    [allTrades, y, m],
  )

  if (!data)
    return (
      <div className="space-y-3">
        <PageTitle>{year}</PageTitle>
        <p className="text-slate-400">This run has no trades closed in {year}.</p>
        <Link to="/years" className={btn2}>
          Back to years
        </Link>
      </div>
    )

  const idx = years.findIndex((r) => r.year === y)
  const prev = years[idx - 1]
  const next = years[idx + 1]
  const ranked = [...selection].sort((a, b) => b.profit - a.profit)
  const best = ranked.slice(0, 5)
  const worst = ranked.slice(-5).reverse()
  const streaks = lossStreaks(selection)
  const monthData = data.months.map((mo) => ({ ...mo, label: mo.name }))
  const curve = sample(selection.map((t) => ({ t: t.closeTime.getTime(), balance: t.balanceAfter })))
  const sel = m === null ? data : data.months[m]
  const title = m === null ? String(y) : `${FULL[m]} ${y}`

  return (
    <div className="space-y-4">
      <PageTitle
        right={
          <div className="flex gap-2">
            {prev && (
              <Link to={`/years/${prev.year}`} className={btn2}>
                ← {prev.year}
              </Link>
            )}
            <Link to="/years" className={btn2}>
              All years
            </Link>
            {next && (
              <Link to={`/years/${next.year}`} className={btn2}>
                {next.year} →
              </Link>
            )}
          </div>
        }
      >
        {title}
      </PageTitle>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Net profit" value={signed(sel.net)} color={tone(sel.net)} sub={m === null ? `${pct(data.returnPct)} for the year` : undefined} />
        <Stat label="Trades" value={sel.trades} sub={`${sel.wins} wins · ${sel.losses} losses`} />
        <Stat label="Win rate" value={pct(sel.winRate, 1)} sub={`profit factor ${sel.profitFactor ?? '–'}`} />
        <Stat label="Longest losing streak" value={streaks[0] ? `${streaks[0].count} trades` : selection.length ? '1 trade or none' : '–'} color="text-rose-400" />
        {m === null && (
          <>
            <Stat label="Max drawdown" value={money(data.maxDrawdown)} color="text-rose-400" sub={`${pct(data.maxDrawdownPct)} (measured inside ${y})`} />
            <Stat label="Start balance" value={money(data.startBalance)} />
            <Stat label="End balance" value={money(data.endBalance)} />
            <Stat label="Longest winning streak" value={`${data.maxWinStreak} trades`} color="text-emerald-400" />
          </>
        )}
      </div>

      <Card
        title="Profit per month (click a bar to see only that month)"
        right={
          m !== null && (
            <button className={btn2} onClick={() => setSp({})}>
              Show whole year
            </button>
          )
        }
      >
        <div className="h-60">
          <ResponsiveContainer>
            <BarChart data={monthData}>
              <CartesianGrid stroke="#1e293b" vertical={false} />
              <XAxis dataKey="label" tick={axis} />
              <YAxis tick={axis} tickFormatter={(v) => money(v, 0)} width={70} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => [signed(v), 'Net']} cursor={{ fill: '#1e293b' }} />
              <ReferenceLine y={0} stroke="#475569" />
              <Bar dataKey="net" cursor="pointer" onClick={(d) => d.trades && setSp({ m: String(d.month) })}>
                {monthData.map((mo) => (
                  <Cell key={mo.month} fill={mo.net >= 0 ? GREEN : RED} fillOpacity={m === null || m === mo.month ? 1 : 0.3} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card title="Month by month">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs uppercase text-slate-400">
                {['Month', 'Net profit', 'Trades', 'Win rate', 'Best trade', 'Worst trade'].map((h) => (
                  <th key={h} className="px-2 py-2">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.months.map((mo) => (
                <tr
                  key={mo.month}
                  onClick={() => mo.trades && setSp({ m: String(mo.month) })}
                  className={`border-b border-slate-800/60 ${mo.trades ? 'cursor-pointer hover:bg-slate-800/50' : 'text-slate-600'} ${m === mo.month ? 'bg-slate-800' : ''}`}
                >
                  <td className="px-2 py-1.5 font-medium">{FULL[mo.month]}</td>
                  <td className={`px-2 py-1.5 ${mo.trades ? tone(mo.net) : ''}`}>{mo.trades ? signed(mo.net) : '–'}</td>
                  <td className="px-2 py-1.5">{mo.trades}</td>
                  <td className="px-2 py-1.5">{mo.trades ? pct(mo.winRate, 1) : '–'}</td>
                  <td className="px-2 py-1.5 text-emerald-400">{mo.best ? signed(mo.best.profit) : '–'}</td>
                  <td className="px-2 py-1.5 text-rose-400">{mo.worst ? signed(mo.worst.profit) : '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title={`Balance during ${title}`}>
        <div className="h-60">
          <ResponsiveContainer>
            <AreaChart data={curve}>
              <defs>
                <linearGradient id="yeq" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={BLUE} stopOpacity={0.4} />
                  <stop offset="100%" stopColor={BLUE} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#1e293b" vertical={false} />
              <XAxis dataKey="t" type="number" scale="time" domain={['dataMin', 'dataMax']} tickFormatter={(t) => fmtDate(new Date(t)).slice(5)} tick={axis} />
              <YAxis tick={axis} domain={['auto', 'auto']} tickFormatter={(v) => money(v, 0)} width={70} />
              <Tooltip contentStyle={tooltipStyle} labelFormatter={(t) => fmtDate(new Date(t))} formatter={(v) => [money(v), 'Balance']} />
              <Area type="monotone" dataKey="balance" stroke={BLUE} fill="url(#yeq)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title={`Best 5 trades · ${title}`}>
          <TradeList trades={best} />
        </Card>
        <Card title={`Worst 5 trades · ${title}`}>
          <TradeList trades={worst} />
        </Card>
      </div>

      <Card title={`Losing streaks (2 or more in a row) · ${title}`}>
        {streaks.length ? (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs uppercase text-slate-400">
                <th className="px-2 py-2">Trades in a row</th>
                <th className="px-2 py-2">Lost</th>
                <th className="px-2 py-2">From</th>
                <th className="px-2 py-2">To</th>
              </tr>
            </thead>
            <tbody>
              {streaks.slice(0, 10).map((s, i) => (
                <tr key={i} className="border-b border-slate-800/60">
                  <td className="px-2 py-1.5 font-medium">{s.count}</td>
                  <td className="px-2 py-1.5 text-rose-400">{signed(s.profit)}</td>
                  <td className="px-2 py-1.5">{fmtDate(s.start)}</td>
                  <td className="px-2 py-1.5">{fmtDate(s.end)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-sm text-slate-500">No losing streaks of 2 or more</p>
        )}
      </Card>

      <Card title={`All trades · ${title}`}>
        <TradesTable key={`${y}-${m}`} trades={selection} runId={current.id} />
      </Card>
    </div>
  )
}