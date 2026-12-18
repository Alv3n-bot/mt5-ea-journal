const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const r2 = (x) => Math.round(x * 100) / 100
const isWin = (t) => t.profit >= 0 // same rule as MT5: a trade closed at 0 counts as a win

// Splits trades (already in closing order) into runs of wins or runs of losses
function findStreaks(trades) {
  const out = []
  let cur = null
  for (const t of trades) {
    const type = isWin(t) ? 'win' : 'loss'
    if (!cur || cur.type !== type) {
      cur = { type, count: 0, profit: 0, start: t.closeTime, end: t.closeTime }
      out.push(cur)
    }
    cur.count++
    cur.profit = r2(cur.profit + t.profit)
    cur.end = t.closeTime
  }
  return out
}

// Biggest balance fall from a peak, for a list of trades starting at startBalance
function drawdownOf(trades, startBalance) {
  let peak = startBalance
  let maxAbs = 0
  let maxPct = 0
  for (const t of trades) {
    if (t.balanceAfter > peak) peak = t.balanceAfter
    const dd = peak - t.balanceAfter
    if (dd > maxAbs) maxAbs = dd
    if (peak > 0 && dd / peak > maxPct) maxPct = dd / peak
  }
  return { abs: r2(maxAbs), pct: r2(maxPct * 100) }
}

function summarise(trades) {
  const wins = trades.filter(isWin)
  const losses = trades.filter((t) => !isWin(t))
  const grossProfit = wins.reduce((a, t) => a + t.profit, 0)
  const grossLoss = losses.reduce((a, t) => a + t.profit, 0)
  const sorted = [...trades].sort((a, b) => b.profit - a.profit)
  return {
    trades: trades.length,
    wins: wins.length,
    losses: losses.length,
    winRate: trades.length ? r2((wins.length / trades.length) * 100) : 0,
    net: r2(grossProfit + grossLoss),
    grossProfit: r2(grossProfit),
    grossLoss: r2(grossLoss),
    profitFactor: grossLoss ? r2(grossProfit / Math.abs(grossLoss)) : null,
    avgWin: wins.length ? r2(grossProfit / wins.length) : 0,
    avgLoss: losses.length ? r2(grossLoss / losses.length) : 0,
    best: sorted[0] || null,
    worst: sorted[sorted.length - 1] || null,
  }
}

// Every period where the balance sat below its previous high
function drawdownPeriods(trades, deposit) {
  const periods = []
  let peak = deposit
  let peakDate = trades.length ? trades[0].openTime : null
  let cur = null
  for (const t of trades) {
    if (t.balanceAfter >= peak) {
      if (cur) {
        cur.recovered = t.closeTime
        cur.days = Math.round((t.closeTime - cur.peakDate) / 86400000)
        periods.push(cur)
        cur = null
      }
      peak = t.balanceAfter
      peakDate = t.closeTime
    } else {
      const dd = peak - t.balanceAfter
      if (!cur) cur = { peakDate, peakBalance: peak, troughDate: t.closeTime, troughBalance: t.balanceAfter, depth: 0, pct: 0, recovered: null, days: null }
      if (dd > cur.depth) {
        cur.depth = r2(dd)
        cur.pct = r2((dd / peak) * 100)
        cur.troughDate = t.closeTime
        cur.troughBalance = t.balanceAfter
      }
    }
  }
  if (cur) {
    cur.days = Math.round((trades[trades.length - 1].closeTime - cur.peakDate) / 86400000)
    periods.push(cur) // still not recovered at the end of the test
  }
  return periods.sort((a, b) => b.depth - a.depth)
}

// Main entry: pass the result of parseReport() and get everything the pages need
export function computeStats(report) {
  const { trades, meta } = report
  const deposit = meta.deposit || 0
  const sorted = [...trades].sort((a, b) => a.closeTime - b.closeTime || a.n - b.n)

  // ---- Overall ----
  const overall = summarise(sorted)
  const streaks = findStreaks(sorted)
  const winStreaks = streaks.filter((s) => s.type === 'win')
  const lossStreaks = streaks.filter((s) => s.type === 'loss')
  overall.maxWinStreak = winStreaks.reduce((m, s) => Math.max(m, s.count), 0)
  overall.maxLossStreak = lossStreaks.reduce((m, s) => Math.max(m, s.count), 0)
  const dd = drawdownOf(sorted, deposit)
  overall.maxDrawdown = dd.abs
  overall.maxDrawdownPct = dd.pct
  overall.endBalance = sorted.length ? sorted[sorted.length - 1].balanceAfter : deposit
  overall.startBalance = deposit

  // ---- Years and months ----
  const years = []
  const yearNums = [...new Set(sorted.map((t) => t.closeTime.getFullYear()))].sort((a, b) => a - b)
  let startBal = deposit
  for (const y of yearNums) {
    const yt = sorted.filter((t) => t.closeTime.getFullYear() === y)
    const s = summarise(yt)
    const ydd = drawdownOf(yt, startBal)
    const yStreaks = findStreaks(yt) // streaks inside this year only (they restart on 1 Jan)
    const ranked = [...yt].sort((a, b) => b.profit - a.profit)
    const months = MONTHS.map((name, m) => {
      const mt = yt.filter((t) => t.closeTime.getMonth() === m)
      return { month: m, name, ...summarise(mt) }
    })
    const endBal = yt[yt.length - 1].balanceAfter
    years.push({
      year: y,
      ...s,
      startBalance: startBal,
      endBalance: endBal,
      returnPct: startBal ? r2(((endBal - startBal) / startBal) * 100) : 0,
      maxDrawdown: ydd.abs,
      maxDrawdownPct: ydd.pct,
      maxWinStreak: yStreaks.filter((x) => x.type === 'win').reduce((m, x) => Math.max(m, x.count), 0),
      maxLossStreak: yStreaks.filter((x) => x.type === 'loss').reduce((m, x) => Math.max(m, x.count), 0),
      lossStreaks: yStreaks.filter((x) => x.type === 'loss' && x.count >= 2).sort((a, b) => b.count - a.count),
      bestTrades: ranked.slice(0, 5),
      worstTrades: ranked.slice(-5).reverse(),
      months,
    })
    startBal = endBal
  }

  // ---- Month-by-month heatmap and losing months in a row ----
  const heatmap = years.map((y) => ({ year: y.year, months: y.months.map((m) => (m.trades ? m.net : null)) }))
  const allMonths = years.flatMap((y) => y.months.map((m) => ({ year: y.year, ...m })))
  const traded = allMonths.filter((m) => m.trades)
  const bestMonth = traded.reduce((b, m) => (!b || m.net > b.net ? m : b), null)
  const worstMonth = traded.reduce((b, m) => (!b || m.net < b.net ? m : b), null)
  let run = 0
  let maxLosingMonths = 0
  for (const m of allMonths) {
    if (m.trades && m.net < 0) run++
    else run = 0
    maxLosingMonths = Math.max(maxLosingMonths, run)
  }

  // ---- Chart series (one point per closed trade) ----
  let peak = deposit
  const equityCurve = [{ date: sorted.length ? sorted[0].openTime : null, balance: deposit, drawdownPct: 0 }]
  for (const t of sorted) {
    if (t.balanceAfter > peak) peak = t.balanceAfter
    equityCurve.push({
      date: t.closeTime,
      balance: t.balanceAfter,
      drawdownPct: peak ? r2(((peak - t.balanceAfter) / peak) * 100) : 0,
    })
  }

  return {
    meta,
    overall,
    years,
    heatmap,
    bestMonth,
    worstMonth,
    maxLosingMonths,
    streaks: {
      loss: [...lossStreaks].sort((a, b) => b.count - a.count),
      win: [...winStreaks].sort((a, b) => b.count - a.count),
    },
    drawdowns: drawdownPeriods(sorted, deposit),
    equityCurve,
    trades: sorted,
  }
}