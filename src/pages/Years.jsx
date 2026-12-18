import { Link, useNavigate } from 'react-router-dom'
import { useRuns } from '../lib/RunsContext'
import { money, pct, signed, tone } from '../lib/format'
import { Card, PageTitle } from '../components/ui'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export default function Years() {
  const { current } = useRuns()
  const navigate = useNavigate()
  const { years, heatmap } = current.stats
  const maxAbs = Math.max(1, ...heatmap.flatMap((r) => r.months.map((v) => Math.abs(v ?? 0))))

  const cellColor = (v) => {
    if (v == null) return 'transparent'
    const a = 0.12 + 0.7 * (Math.abs(v) / maxAbs)
    return v >= 0 ? `rgba(16,185,129,${a})` : `rgba(244,63,94,${a})`
  }

  return (
    <div className="space-y-4">
      <PageTitle>Years & months</PageTitle>

      <Card title="Each year (click a row)">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs uppercase text-slate-400">
                {['Year', 'Net profit', 'Return', 'Trades', 'Win rate', 'Profit factor', 'Max drawdown', 'Drawdown %', 'Longest loss streak', 'End balance'].map((h) => (
                  <th key={h} className="px-2 py-2">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {years.map((y) => (
                <tr key={y.year} onClick={() => navigate(`/years/${y.year}`)} className="cursor-pointer border-b border-slate-800/60 hover:bg-slate-800/50">
                  <td className="px-2 py-2 font-semibold text-white">{y.year}</td>
                  <td className={`px-2 py-2 font-medium ${tone(y.net)}`}>{signed(y.net)}</td>
                  <td className={`px-2 py-2 ${tone(y.returnPct)}`}>{pct(y.returnPct)}</td>
                  <td className="px-2 py-2">{y.trades}</td>
                  <td className="px-2 py-2">{pct(y.winRate, 1)}</td>
                  <td className="px-2 py-2">{y.profitFactor ?? '–'}</td>
                  <td className="px-2 py-2 text-rose-400">{money(y.maxDrawdown)}</td>
                  <td className="px-2 py-2 text-rose-400">{pct(y.maxDrawdownPct, 1)}</td>
                  <td className="px-2 py-2">{y.maxLossStreak}</td>
                  <td className="px-2 py-2">{money(y.endBalance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Month heatmap (click a month)">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-separate border-spacing-1 text-sm">
            <thead>
              <tr className="text-xs uppercase text-slate-400">
                <th className="px-2 py-1 text-left">Year</th>
                {MONTHS.map((m) => (
                  <th key={m} className="px-2 py-1">
                    {m}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {heatmap.map((row) => (
                <tr key={row.year}>
                  <td className="px-2 py-1 font-semibold text-white">
                    <Link to={`/years/${row.year}`} className="hover:underline">
                      {row.year}
                    </Link>
                  </td>
                  {row.months.map((v, m) => (
                    <td
                      key={m}
                      onClick={() => v != null && navigate(`/years/${row.year}?m=${m}`)}
                      style={{ backgroundColor: cellColor(v) }}
                      className={`rounded px-2 py-2 text-center text-xs ${v != null ? 'cursor-pointer text-white hover:ring-1 hover:ring-slate-300' : 'text-slate-600'}`}
                    >
                      {v == null ? '–' : money(v, 0)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}