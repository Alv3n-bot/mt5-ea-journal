const p2 = (n) => String(n).padStart(2, '0')

export const money = (n, d = 2) =>
  n == null ? '–' : (n < 0 ? '-' : '') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
export const signed = (n, d = 2) => (n == null ? '–' : (n > 0 ? '+' : '') + money(n, d))
export const pct = (n, d = 2) => (n == null ? '–' : n.toFixed(d) + '%')
export const fmtDate = (d) => (d ? `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}` : '–')
export const fmtDateTime = (d) => (d ? `${fmtDate(d)} ${p2(d.getHours())}:${p2(d.getMinutes())}` : '–')

// text colour for a profit number
export const tone = (n) => (n > 0 ? 'text-emerald-400' : n < 0 ? 'text-rose-400' : 'text-slate-300')

// keeps charts fast: shrink a long list to roughly "max" points (always keeps the last one)
export function sample(arr, max = 700) {
  if (arr.length <= max) return arr
  const step = Math.ceil(arr.length / max)
  const out = arr.filter((_, i) => i % step === 0)
  if (out[out.length - 1] !== arr[arr.length - 1]) out.push(arr[arr.length - 1])
  return out
}

// one axis tick per year (1 Jan), so a time axis never repeats a year label
export function yearTicks(...lists) {
  const times = lists.flat().map((p) => p.t)
  if (!times.length) return []
  const first = new Date(Math.min(...times)).getFullYear()
  const last = new Date(Math.max(...times)).getFullYear()
  const every = Math.ceil((last - first + 1) / 14)
  const out = []
  for (let y = first; y <= last; y += every) out.push(new Date(y, 0, 1).getTime())
  return out
}