import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useNavigate } from 'react-router-dom'
import { useRuns } from '../lib/RunsContext'
import { fmtDate, money, pct, sample, signed, tone, yearTicks } from '../lib/format'
import { axis, BLUE, Card, GREEN, PageTitle, RED, Stat, tooltipStyle } from '../components/ui'

export default function Dashboard() {
  const { current } = useRuns()
  const navigate = useNavigate()
  const { overall: o, years, equityCurve, bestMonth, worstMonth, maxLosingMonths, meta } = current.stats
  const curve = sample(equityCurve.map((p) => ({ t: p.date.getTime(), balance: p.balance, dd: -p.drawdownPct })))
  const ticks = yearTicks(curve)
  const yearBars = years.map((y) => ({ year: y.year, net: y.net }))
  const ret = o.startBalance ? ((o.endBalance - o.startBalance) / o.startBalance) * 100 : 0
  const inputs = Object.entries(meta.inputs)
  const dateTick = (t) => new Date(t).getFullYear()
  const dateLabel = (t) => fmtDate(new Date(t))

  return (
    <div className="space-y-4">
      <PageTitle>{current.name}</PageTitle>
      {current.note && <p className="rounded-lg border border-slate-800 bg-slate-900 p-3 text-sm text-slate-300">{current.note}</p>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Net profit" value={signed(o.net)} color={tone(o.net)} sub={`${pct(ret)} on ${money(o.startBalance, 0)}`} />
        <Stat label="Trades" value={o.trades} sub={`${o.wins} wins · ${o.losses} losses`} />
        <Stat label="Win rate" value={pct(o.winRate)} sub="breakeven counts as a win (like MT5)" />
        <Stat label="Profit factor" value={o.profitFactor ?? '–'} sub={`avg win ${money(o.avgWin)} · avg loss ${money(o.avgLoss)}`} />
        <Stat label="Max drawdown" value={money(o.maxDrawdown)} color="text-rose-400" sub={`${pct(o.maxDrawdownPct)} of peak balance`} />
        <Stat label="Longest losing streak" value={`${o.maxLossStreak} trades`} color="text-rose-400" />
        <Stat label="Longest winning streak" value={`${o.maxWinStreak} trades`} color="text-emerald-400" />
        <Stat label="Losing months in a row" value={maxLosingMonths} sub="most in a row" />
        <Stat label="Best trade" value={signed(o.best?.profit)} color="text-emerald-400" sub={fmtDate(o.best?.closeTime)} />
        <Stat label="Worst trade" value={signed(o.worst?.profit)} color="text-rose-400" sub={fmtDate(o.worst?.closeTime)} />
        <Stat label="Best month" value={signed(bestMonth?.net)} color="text-emerald-400" sub={bestMonth && `${bestMonth.name} ${bestMonth.year}`} />
        <Stat label="Worst month" value={signed(worstMonth?.net)} color="text-rose-400" sub={worstMonth && `${worstMonth.name} ${worstMonth.year}`} />
      </div>

      <Card title="Equity curve (balance)">
        <div className="h-72">
          <ResponsiveContainer>
            <AreaChart data={curve}>
              <defs>
                <linearGradient id="eq" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={BLUE} stopOpacity={0.4} />
                  <stop offset="100%" stopColor={BLUE} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#1e293b" vertical={false} />
              <XAxis dataKey="t" type="number" scale="time" domain={['dataMin', 'dataMax']} ticks={ticks} tickFormatter={dateTick} tick={axis} />
              <YAxis tick={axis} domain={['auto', 'auto']} tickFormatter={(v) => money(v, 0)} width={70} />
              <Tooltip contentStyle={tooltipStyle} labelFormatter={dateLabel} formatter={(v) => [money(v), 'Balance']} />
              <ReferenceLine y={o.startBalance} stroke="#475569" strokeDasharray="4 4" />
              <Area type="monotone" dataKey="balance" stroke={BLUE} fill="url(#eq)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card title="Drawdown from the highest balance (%)">
        <div className="h-52">
          <ResponsiveContainer>
            <AreaChart data={curve}>
              <CartesianGrid stroke="#1e293b" vertical={false} />
              <XAxis dataKey="t" type="number" scale="time" domain={['dataMin', 'dataMax']} ticks={ticks} tickFormatter={dateTick} tick={axis} />
              <YAxis tick={axis} tickFormatter={(v) => v + '%'} width={50} />
              <Tooltip contentStyle={tooltipStyle} labelFormatter={dateLabel} formatter={(v) => [pct(v), 'Drawdown']} />
              <Area type="monotone" dataKey="dd" stroke={RED} fill={RED} fillOpacity={0.25} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card title="Profit per year (click a bar to open the year)">
        <div className="h-60">
          <ResponsiveContainer>
            <BarChart data={yearBars}>
              <CartesianGrid stroke="#1e293b" vertical={false} />
              <XAxis dataKey="year" tick={axis} />
              <YAxis tick={axis} tickFormatter={(v) => money(v, 0)} width={70} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => [signed(v), 'Net']} cursor={{ fill: '#1e293b' }} />
              <ReferenceLine y={0} stroke="#475569" />
              <Bar dataKey="net" cursor="pointer" onClick={(d) => navigate(`/years/${d.year}`)}>
                {yearBars.map((y) => (
                  <Cell key={y.year} fill={y.net >= 0 ? GREEN : RED} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {inputs.length > 0 && (
        <Card title="Bot settings used in this run">
          <div className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {inputs.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 border-b border-slate-800/60 py-1">
                <span className="text-slate-400">{k}</span>
                <span className="text-slate-200">{v}</span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}