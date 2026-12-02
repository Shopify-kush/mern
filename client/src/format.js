// Display helpers (Indian formats)
export const formatDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
export const formatDateTime = (d) =>
  new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })
export const formatRupees = (n) => `₹${Number(n).toLocaleString('en-IN')}`

// Short rupee amounts for charts and tiles: ₹950, ₹12K, ₹1.5L, ₹2.4Cr (Indian lakh / crore)
export function formatRupeesCompact(n) {
  const sign = n < 0 ? '−' : ''
  const a = Math.abs(n)
  const short = (v, unit) => `${sign}₹${Number(v.toFixed(v < 10 ? 1 : 0))}${unit}`
  if (a >= 1e7) return short(a / 1e7, 'Cr')
  if (a >= 1e5) return short(a / 1e5, 'L')
  if (a >= 1e3) return short(a / 1e3, 'K')
  return `${sign}₹${a}`
}

// Bucket labels in India time: "30 Nov" for weeks, "Dec 26" for months
export const formatBucket = (date, unit) =>
  new Date(date).toLocaleDateString('en-IN', unit === 'week'
    ? { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' }
    : { month: 'short', year: '2-digit', timeZone: 'Asia/Kolkata' })
