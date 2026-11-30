function pad(n) {
  return n < 10 ? `0${n}` : `${n}`
}

function formatYi(n, digits) {
  const d = digits == null ? 2 : digits
  if (n == null || Number.isNaN(n)) return '--'
  const abs = Math.abs(n)
  const sign = n < 0 ? '-' : ''
  // 自带单位，避免模板再拼「亿」导致「1.39万亿 亿」
  if (abs >= 10000) return `${sign}${(abs / 10000).toFixed(2)}万亿`
  return `${sign}${abs.toFixed(d)}亿`
}

function formatSignedYi(n, digits) {
  if (n == null || Number.isNaN(n)) return '--'
  const d = digits == null ? 2 : digits
  const prefix = n > 0 ? '+' : ''
  return `${prefix}${n.toFixed(d)}`
}

function formatShares(n) {
  if (n == null || Number.isNaN(n)) return '--'
  const prefix = n > 0 ? '+' : ''
  return `${prefix}${n.toFixed(2)}亿份`
}

function formatPct(n, digits) {
  if (n == null || Number.isNaN(n)) return '--'
  const d = digits == null ? 2 : digits
  const prefix = n > 0 ? '+' : ''
  return `${prefix}${n.toFixed(d)}%`
}

function pnlClass(n) {
  if (n > 0) return 'up'
  if (n < 0) return 'down'
  return 'flat'
}

/** A 股习惯：涨红跌绿 */
function changeClass(n) {
  return pnlClass(n)
}

function todayLabel() {
  const now = new Date()
  // 展示用：按 Asia/Shanghai 近似（环境若已是本地则直接用）
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

module.exports = {
  formatYi,
  formatSignedYi,
  formatShares,
  formatPct,
  pnlClass,
  changeClass,
  todayLabel
}
