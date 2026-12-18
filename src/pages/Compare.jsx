import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useRuns } from '../lib/RunsContext'
import { fmtDate, money, pct, sample, signed, yearTicks } from '../lib/format'
import { AMBER, axis, BLUE, Card, field, PageTitle, tooltipStyle } from '../components/ui'

export default function Compare() {
  const { goodRuns, currentId } = useRuns()
  const [aId, setA] = useState(currentId)
  const [bId, setB] = useState(goodRuns.find((r) => r.id !== currentId)?.id || '')
  const a = goodRuns.find((r) => r.id === aId)
  const b = goodRuns.find((r) => r.id === bId)

  const yearRows = useMemo(() => {
    if (!a || !b) return []
    const all = [...new Set([...a.stats.years.map((y) => y.year), ...b.stats.years.map((y) => y.year)])].sort()
    return all.map((yr) => ({
      year: yr,
      A: a.stats.years.find((y) => y.year === yr)?.net ?? 0,
      B: b.stats.years.find((y) => y.year === yr)?.net ?? 0,
    }))
  }, [a, b])

  if (goodRuns.length < 2)
    return (
      <div className="space-y-3">
        <PageTitle>Compare runs</PageTitle>
        <p className="text-slate-400">You need at least two runs. Add another report on the Runs & import page.</p>
      </div>
    )

  const picker = (value, set) => (
    <select className={field} value={value} onChange={(e) => set(e.target.value)}>
      {goodRuns.map((r) => (
        <option key={r.id} value={r.id}>
          {r.name}
        </option>
      ))}
    </select>
  )

  const metrics = a && b ? [
    ['Net profit', (o) => signed(o.net)],
    ['Trades', (o) => o.trades],
    ['Win rate', (o) => pct(o.winRate, 1)],
    ['Profit factor', (o) => o.profitFactor ?? '–'],
    ['Max drawdown', (o) => `${money(o.maxDrawdown)} (${pct(o.maxDrawdownPct, 1)})`],
    ['Longest losing streak', (o) => o.maxLossStreak],
    ['Longest winning streak', (o) => o.maxWinStreak],
    ['Best trade', (o) => signed(o.best?.profit)],
    ['Worst trade', (o) => signed(o.worst?.profit)],
    ['End balance', (o) => money(o.endBalance)],
  ] : []

  const keys = a && b ? [...new Set([...Object.keys(a.stats.meta.inputs), ...Object.keys(b.stats.meta.inputs)])] : []
  const diffs = keys.filter((k) => a.stats.meta.inputs[k] !== b.stats.meta.inputs[k])
  const line = (r) => sample(r.stats.equityCurve.map((p) => ({ t: p.date.getTime(), balance: p.balance })))
  const ticks = a && b ? yearTicks(line(a), line(b)) : []

  return (
    <div className="space-y-4">
      <PageTitle
        right={
          <div className="flex flex-wrap items-center gap-2 text-sm text-slate-400">
            <span className="text-sky-400">A</span> {picker(aId, setA)} <span className="text-amber-400">B</span> {picker(bId, setB)}
          </div>
        }
      >
        Compare runs
      </PageTitle>

      {a && b && (
        <>
          <Card title="Side by side">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs uppercase text-slate-400">
                  <th className="px-2 py-2">Metric</th>
                  <th className="px-2 py-2 text-sky-400">A · {a.name}</th>
                  <th className="px-2 py-2 text-amber-400">B · {b.name}</th>
                </tr>
              </thead>
              <tbody>
                {metrics.map(([label, f]) => (
                  <tr key={label} className="border-b border-slate-800/60">
                    <td className="px-2 py-1.5 text-slate-400">{label}</td>
                    <td className="px-2 py-1.5">{f(a.stats.overall)}</td>
                    <td className="px-2 py-1.5">{f(b.stats.overall)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <Card title="Balance over time">
            <div className="h-72">
              <ResponsiveContainer>
                <LineChart>
                  <CartesianGrid stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="t" type="number" scale="time" domain={['dataMin', 'dataMax']} ticks={ticks} tickFormatter={(t) => new Date(t).getFullYear()} tick={axis} />
                  <YAxis tick={axis} domain={['auto', 'auto']} tickFormatter={(v) => money(v, 0)} width={70} />
                  <Tooltip contentStyle={tooltipStyle} labelFormatter={(t) => fmtDate(new Date(t))} formatter={(v) => money(v)} />
                  <Legend />
                  <Line data={line(a)} dataKey="balance" name="A" stroke={BLUE} dot={false} />
                  <Line data={line(b)} dataKey="balance" name="B" stroke={AMBER} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card title="Profit per year">
            <div className="h-64">
              <ResponsiveContainer>
                <BarChart data={yearRows}>
                  <CartesianGrid stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="year" tick={axis} />
                  <YAxis tick={axis} tickFormatter={(v) => money(v, 0)} width={70} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => signed(v)} cursor={{ fill: '#1e293b' }} />
                  <Legend />
                  <Bar dataKey="A" fill={BLUE} />
                  <Bar dataKey="B" fill={AMBER} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card title="Bot settings that differ">
            {diffs.length ? (
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs uppercase text-slate-400">
                    <th className="px-2 py-2">Setting</th>
                    <th className="px-2 py-2">A</th>
                    <th className="px-2 py-2">B</th>
                  </tr>
                </thead>
                <tbody>
                  {diffs.map((k) => (
                    <tr key={k} className="border-b border-slate-800/60">
                      <td className="px-2 py-1.5 text-slate-400">{k}</td>
                      <td className="px-2 py-1.5">{a.stats.meta.inputs[k] ?? '–'}</td>
                      <td className="px-2 py-1.5">{b.stats.meta.inputs[k] ?? '–'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-sm text-slate-500">Both runs used the same settings</p>
            )}
          </Card>
        </>
      )}
    </div>
  )
}