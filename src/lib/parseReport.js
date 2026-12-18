import * as XLSX from 'xlsx'

// "2013.01.02 14:31:24" -> Date (treated as plain local time, no timezone shifts)
function parseTime(s) {
  const m = /^(\d{4})\.(\d{2})\.(\d{2})(?: (\d{2}):(\d{2}):(\d{2}))?/.exec(String(s || '').trim())
  if (!m) return null
  return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0))
}

// "4 907.78 (34.05%)" -> 4907.78
function num(v) {
  if (typeof v === 'number') return v
  const m = /-?[\d\s]+(?:\.\d+)?/.exec(String(v ?? '').replace(/\u00a0/g, ' '))
  return m ? parseFloat(m[0].replace(/\s/g, '')) : null
}

// "0.05 / 0.05" or "0.05" -> 0.05
function volume(v) {
  return parseFloat(String(v ?? '').split('/')[0]) || 0
}

// Reads one MT5 Strategy Tester report (.xlsx) and returns { meta, summary, trades, balanceCurve }
export function parseReport(arrayBuffer, fileName = '') {
  const wb = XLSX.read(arrayBuffer, { type: 'array' })
  const ws = wb.Sheets[wb.SheetNames[0]]
  const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null, raw: true })

  // ---- Settings block (top of the sheet) ----
  const meta = { fileName, expert: '', symbol: '', period: '', deposit: 0, inputs: {} }
  const dealsAt = rows.findIndex((r) => r[0] === 'Deals')
  if (dealsAt === -1) throw new Error('No "Deals" section found. Is this an MT5 Strategy Tester report?')

  for (const r of rows.slice(0, dealsAt)) {
    if (r[0] === 'Expert:') meta.expert = r[3]
    if (r[0] === 'Symbol:') meta.symbol = r[3]
    if (r[0] === 'Period:') meta.period = r[3]
    if (r[0] === 'Initial Deposit:') meta.deposit = num(r[3])
    if (r[0] === 'Orders') break
    // setting lines look like "RiskPercent=1.0"; group headings end with "=" and are skipped
    if (r[3] && typeof r[3] === 'string' && r[3].includes('=') && !r[3].trim().endsWith('=')) {
      const i = r[3].indexOf('=')
      meta.inputs[r[3].slice(0, i).trim()] = r[3].slice(i + 1).trim()
    }
  }

  // ---- MT5's own summary numbers (used to double-check our maths) ----
  const summary = {}
  const label = (key, v) => (summary[key] = v)
  for (const r of rows.slice(0, dealsAt)) {
    for (let c = 0; c < r.length - 3; c++) {
      const k = typeof r[c] === 'string' ? r[c].trim() : ''
      const v = r[c + 3]
      if (k === 'Total Net Profit:') label('netProfit', num(v))
      if (k === 'Gross Profit:') label('grossProfit', num(v))
      if (k === 'Gross Loss:') label('grossLoss', num(v))
      if (k === 'Profit Factor:') label('profitFactor', num(v))
      if (k === 'Total Trades:') label('totalTrades', num(v))
      if (k === 'Profit Trades (% of total):') label('winTrades', num(v))
      if (k === 'Loss Trades (% of total):') label('lossTrades', num(v))
      if (k === 'Largest profit trade:') label('largestWin', num(v))
      if (k === 'Largest loss trade:') label('largestLoss', num(v))
      if (k === 'Balance Drawdown Maximal:') label('balanceDDMax', num(v))
      if (k === 'Equity Drawdown Maximal:') label('equityDDMax', num(v))
      if (k === 'Maximum consecutive losses ($):') label('maxConsecLosses', num(v))
      if (k === 'Maximum consecutive wins ($):') label('maxConsecWins', num(v))
    }
  }

  // ---- Deals table ----
  const header = rows[dealsAt + 1]
  const col = {}
  header.forEach((h, i) => h && (col[String(h).trim()] = i))
  const need = ['Time', 'Type', 'Direction', 'Volume', 'Price', 'Profit', 'Balance']
  for (const n of need) if (col[n] === undefined) throw new Error(`Deals table is missing the "${n}" column`)

  const deals = rows
    .slice(dealsAt + 2)
    .filter((r) => r[col.Time] && parseTime(r[col.Time]))
    .map((r) => ({
      time: parseTime(r[col.Time]),
      id: r[col.Deal],
      type: r[col.Type], // buy | sell | balance
      direction: r[col.Direction], // in | out
      volume: volume(r[col.Volume]),
      price: r[col.Price],
      commission: r[col.Commission] || 0,
      swap: r[col.Swap] || 0,
      profit: r[col.Profit] || 0,
      balance: r[col.Balance],
      comment: r[col.Comment] || '',
    }))

  // ---- Pair every "in" deal with the "out" deal that closed it ----
  // The report has no position id, so we match by direction + volume, and pick the opening deal
  // whose price move explains the profit. (profit = price move x volume x contract size)
  const outs = deals.filter((d) => d.direction === 'out')
  const ins = deals.filter((d) => d.direction === 'in')
  const sideOf = (d) => (d.type === 'sell' ? 'buy' : 'sell') // a sell-out closes a buy-in
  const move = (o, c) => (o.type === 'buy' ? c.price - o.price : o.price - c.price)

  // work out the contract size (100 for gold) from the most common profit / (move x volume)
  const ks = {}
  {
    const tmp = [...ins]
    for (const d of outs) {
      const i = tmp.findIndex((o) => o.type === sideOf(d) && Math.abs(o.volume - d.volume) < 1e-9)
      if (i === -1) continue
      const o = tmp.splice(i, 1)[0]
      const m = move(o, d) * d.volume
      if (Math.abs(m) > 0.5 && Math.abs(d.profit) > 0) {
        const k = Math.round(d.profit / m)
        ks[k] = (ks[k] || 0) + 1
      }
    }
  }
  const contract = Number(Object.entries(ks).sort((a, b) => b[1] - a[1])[0]?.[0]) || 100

  const open = []
  const trades = []
  for (const d of deals) {
    if (d.type === 'balance') continue
    if (d.direction === 'in') {
      open.push(d)
    } else if (d.direction === 'out') {
      const cands = open
        .map((o, i) => ({ o, i }))
        .filter(({ o }) => o.type === sideOf(d) && Math.abs(o.volume - d.volume) < 1e-9)
      let pick = cands.find(({ o }) => Math.abs(move(o, d) * d.volume * contract - d.profit) < 0.06)
      if (!pick) pick = cands[0] // fallback: first-in-first-out
      if (!pick) pick = open.map((o, i) => ({ o, i })).find(({ o }) => o.type === sideOf(d))
      const o = pick ? open.splice(pick.i, 1)[0] : null
      const pnl = d.profit + d.commission + d.swap + (o ? o.commission : 0)
      trades.push({
        n: trades.length + 1,
        side: sideOf(d) === 'buy' ? 'Long' : 'Short',
        volume: d.volume,
        openTime: o ? o.time : d.time,
        closeTime: d.time,
        openPrice: o ? o.price : null,
        closePrice: d.price,
        profit: Math.round(pnl * 100) / 100,
        balanceAfter: d.balance,
        entryComment: o ? o.comment : '',
        exitComment: d.comment,
        isAddOn: o ? /ADD/i.test(o.comment) : false,
      })
    }
  }

  const balanceCurve = deals.map((d) => ({ time: d.time, balance: d.balance }))
  return { meta, summary, trades, balanceCurve }
}