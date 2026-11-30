const { formatYi, formatSignedYi, formatPct, pnlClass } = require('./format')
const config = require('./config')

function enrichTexts(row) {
  return {
    ...row,
    mvText: formatYi(row.marketValue),
    sharesText: `${Number(row.shares).toFixed(2)}亿份`,
    pnlText: formatSignedYi(row.pnl),
    pnlPctText: formatPct(row.pnlPct),
    pnlClass: pnlClass(row.pnl),
    todaySharesText: formatSignedYi(row.todayChangeShares),
    todayValueText: formatSignedYi(row.todayChangeValue),
    todayClass: pnlClass(row.todayChangeValue)
  }
}

function mapOverview(raw) {
  const holdings = (raw.holdings || []).map(enrichTexts)
  const summary = raw.summary || {}
  const cash = raw.cash || {}
  return {
    live: !!raw.live,
    fetchedAtText: raw.fetchedAtText || '',
    meta: raw.meta || {},
    indices: raw.indices || {},
    cash: {
      ...cash,
      remainingText: cash.remaining == null ? '未披露' : formatYi(cash.remaining),
      deployedText: cash.deployed == null ? '--' : formatYi(cash.deployed),
      totalBudgetText: cash.totalBudget == null ? '--' : formatYi(cash.totalBudget),
      usedPct: cash.usedPct == null ? 0 : cash.usedPct
    },
    summary: {
      ...summary,
      totalMVText: formatYi(summary.totalMV),
      totalPnlText: formatSignedYi(summary.totalPnl),
      totalPnlPctText: formatPct(summary.totalPnlPct),
      totalPnlClass: pnlClass(summary.totalPnl),
      todayBuyText: formatSignedYi(summary.todayBuy),
      todaySellText: formatSignedYi(summary.todaySell),
      todayNetText: formatSignedYi(summary.todayNet),
      todayNetClass: pnlClass(summary.todayNet),
      todayMetricLabel: summary.todayMetricLabel || '相对昨收市值波动'
    },
    todayFlows: (raw.todayFlows || []).map((f) => ({
      ...f,
      changeSharesText: formatSignedYi(f.todayChangeShares),
      changeValueText: formatSignedYi(f.todayChangeValue),
      changeClass: pnlClass(f.todayChangeValue)
    })),
    indexBreakdown: (raw.indexBreakdown || []).map((x) => ({
      ...x,
      mvText: formatYi(x.mv),
      todayText: formatSignedYi(x.today),
      todayClass: pnlClass(x.today)
    })),
    topHoldings: (raw.topHoldings || holdings.slice(0, 5)).map(enrichTexts),
    holdings
  }
}

function request(path) {
  const url = `${config.apiBase}${path}`
  return new Promise((resolve, reject) => {
    if (typeof wx !== 'undefined' && wx.request) {
      wx.request({
        url,
        method: 'GET',
        timeout: 20000,
        success(res) {
          if (res.statusCode >= 200 && res.statusCode < 300) resolve(res.data)
          else reject(new Error(`HTTP ${res.statusCode}`))
        },
        fail: reject
      })
      return
    }
    // Node / 预览环境不走这里
    reject(new Error('wx.request unavailable'))
  })
}

function fetchOverview() {
  if (!config.useLive) {
    return Promise.reject(new Error('live disabled'))
  }
  return request('/api/overview').then(mapOverview)
}

function fetchHoldings(filterEntity) {
  const q = filterEntity && filterEntity !== 'all' ? `?entity=${filterEntity}` : ''
  return request(`/api/holdings${q}`).then((raw) => ({
    entities: raw.entities || [],
    list: (raw.list || []).map(enrichTexts),
    meta: raw.meta || {}
  }))
}

function fetchCompare() {
  return request('/api/compare').then((raw) => ({
    series: raw.series || {},
    legend: raw.legend || [],
    meta: raw.meta || {}
  }))
}

function fetchDetail(code) {
  return request(`/api/detail?code=${encodeURIComponent(code)}`).then((raw) => {
    if (!raw || !raw.holding) return null
    return { holding: enrichTexts(raw.holding), meta: raw.meta || {}, shareSeries: [] }
  })
}

module.exports = {
  fetchOverview,
  fetchHoldings,
  fetchCompare,
  fetchDetail,
  mapOverview
}
