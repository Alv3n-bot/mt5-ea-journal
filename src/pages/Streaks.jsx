import { useRuns } from '../lib/RunsContext'
import { fmtDate, money, pct, signed } from '../lib/format'
import { Card, PageTitle } from '../components/ui'

function StreakTable({ rows, color }) {
  return (
    <table className="w-full text-left text-sm">
      <thead>
        <tr className="border-b border-slate-800 text-xs uppercase text-slate-400">
          <th className="px-2 py-2">Trades in a row</th>
          <th className="px-2 py-2">{color === 'rose' ? 'Lost' : 'Made'}</th>
          <th className="px-2 py-2">From</th>
          <th className="px-2 py-2">To</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((s, i) => (
          <tr key={i} className="border-b border-slate-800/60">
            <td className="px-2 py-1.5 font-medium">{s.count}</td>
            <td className={`px-2 py-1.5 ${color === 'rose' ? 'text-rose-400' : 'text-emerald-400'}`}>{signed(s.profit)}</td>
            <td className="px-2 py-1.5">{fmtDate(s.start)}</td>
            <td className="px-2 py-1.5">{fmtDate(s.end)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export default function Streaks() {
  const { current } = useRuns()
  const { streaks, drawdowns } = current.stats

  return (
    <div className="space-y-4">
      <PageTitle>Streaks & drawdowns</PageTitle>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Longest losing streaks (top 15)">
          <StreakTable rows={streaks.loss.slice(0, 15)} color="rose" />
        </Card>
        <Card title="Longest winning streaks (top 15)">
          <StreakTable rows={streaks.win.slice(0, 15)} color="emerald" />
        </Card>
      </div>

      <Card title="Biggest drawdowns (balance falling from a high)">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs uppercase text-slate-400">
                {['Depth', '% of peak', 'Peak date', 'Lowest point', 'Back at the peak', 'Days underwater'].map((h) => (
                  <th key={h} className="px-2 py-2">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {drawdowns.slice(0, 10).map((d, i) => (
                <tr key={i} className="border-b border-slate-800/60">
                  <td className="px-2 py-1.5 font-medium text-rose-400">{money(d.depth)}</td>
                  <td className="px-2 py-1.5 text-rose-400">{pct(d.pct, 1)}</td>
                  <td className="px-2 py-1.5">{fmtDate(d.peakDate)}</td>
                  <td className="px-2 py-1.5">{fmtDate(d.troughDate)}</td>
                  <td className="px-2 py-1.5">{d.recovered ? fmtDate(d.recovered) : <span className="text-amber-400">not recovered</span>}</td>
                  <td className="px-2 py-1.5">{d.days}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          This is balance drawdown (closed trades only). Winning streaks count a trade closed at 0 as a win, the same as MT5.
        </p>
      </Card>
    </div>
  )
}