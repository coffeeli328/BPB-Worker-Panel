const mock = require('../data/mock')
const { formatYi, formatSignedYi, formatPct, pnlClass } = require('./format')

function entityMap() {
  const map = {}
  mock.ENTITIES.forEach((e) => {
    map[e.id] = e
  })
  return map
}

function enrichHolding(h, entities) {
  const e = entities[h.entity] || { name: h.entity, short: h.entity, color: '#888' }
  const pnl = h.marketValue - h.costBasis
  const pnlPct = h.costBasis ? (pnl / h.costBasis) * 100 : 0
  return {
    ...h,
    entityName: e.name,
    entityShort: e.short,
    entityColor: e.color,
    pnl,
    pnlPct,
    pnlText: formatSignedYi(pnl),
    pnlPctText: formatPct(pnlPct),
    pnlClass: pnlClass(pnl),
    mvText: formatYi(h.marketValue),
    sharesText: `${h.shares.toFixed(2)}亿份`,
    todaySharesText: formatSignedYi(h.todayChangeShares),
    todayValueText: formatSignedYi(h.todayChangeValue),
    todayClass: pnlClass(h.todayChangeValue)
  }
}

/**
 * 总览看板
 */
function fetchOverview() {
  const entities = entityMap()
  const holdings = mock.HOLDINGS.map((h) => enrichHolding(h, entities))
  const totalMV = holdings.reduce((s, h) => s + h.marketValue, 0)
  const totalCost = holdings.reduce((s, h) => s + h.costBasis, 0)
  const totalPnl = totalMV - totalCost
  const totalPnlPct = totalCost ? (totalPnl / totalCost) * 100 : 0
  const todayBuy = holdings
    .filter((h) => h.todayChangeValue > 0)
    .reduce((s, h) => s + h.todayChangeValue, 0)
  const todaySell = holdings
    .filter((h) => h.todayChangeValue < 0)
    .reduce((s, h) => s + h.todayChangeValue, 0)
  const todayNet = todayBuy + todaySell

  const byIndex = {}
  holdings.forEach((h) => {
    if (!byIndex[h.index]) byIndex[h.index] = { index: h.index, mv: 0, today: 0 }
    byIndex[h.index].mv += h.marketValue
    byIndex[h.index].today += h.todayChangeValue
  })
  const indexBreakdown = Object.values(byIndex)
    .sort((a, b) => b.mv - a.mv)
    .map((x) => ({
      ...x,
      mvText: formatYi(x.mv),
      todayText: formatSignedYi(x.today),
      todayClass: pnlClass(x.today),
      weight: totalMV ? ((x.mv / totalMV) * 100).toFixed(1) : '0'
    }))

  return Promise.resolve({
    meta: mock.META,
    cash: {
      ...mock.CASH_POOL,
      remainingText: formatYi(mock.CASH_POOL.remaining),
      deployedText: formatYi(mock.CASH_POOL.deployed),
      totalBudgetText: formatYi(mock.CASH_POOL.totalBudget),
      usedPct: ((mock.CASH_POOL.deployed / mock.CASH_POOL.totalBudget) * 100).toFixed(1)
    },
    summary: {
      totalMV,
      totalMVText: formatYi(totalMV),
      totalPnl,
      totalPnlText: formatSignedYi(totalPnl),
      totalPnlPctText: formatPct(totalPnlPct),
      totalPnlClass: pnlClass(totalPnl),
      todayBuy,
      todaySell,
      todayNet,
      todayBuyText: formatSignedYi(todayBuy),
      todaySellText: formatSignedYi(todaySell),
      todayNetText: formatSignedYi(todayNet),
      todayNetClass: pnlClass(todayNet),
      holdingCount: holdings.length
    },
    todayFlows: mock.TODAY_FLOWS.map((f) => {
      const e = entities[f.entity]
      return {
        ...f,
        entityShort: e ? e.short : f.entity,
        changeSharesText: formatSignedYi(f.changeShares),
        changeValueText: formatSignedYi(f.changeValue),
        changeClass: pnlClass(f.changeValue)
      }
    }),
    indexBreakdown,
    topHoldings: holdings.slice().sort((a, b) => b.marketValue - a.marketValue).slice(0, 5)
  })
}

function fetchHoldings(filterEntity) {
  const entities = entityMap()
  let list = mock.HOLDINGS.map((h) => enrichHolding(h, entities))
  if (filterEntity && filterEntity !== 'all') {
    list = list.filter((h) => h.entity === filterEntity || (filterEntity === 'huijin_group' && (h.entity === 'huijin' || h.entity === 'huijin_am')))
  }
  list.sort((a, b) => b.marketValue - a.marketValue)
  return Promise.resolve({
    entities: mock.ENTITIES,
    list,
    meta: mock.META
  })
}

function fetchCompare() {
  return Promise.resolve({
    series: mock.SERIES,
    meta: mock.META,
    legend: [
      { key: 'team', name: '国家队份额', color: '#3ECFBF' },
      { key: 'cyb', name: '创业板指', color: '#D4A84B' },
      { key: 'hs300', name: '沪深300', color: '#7B9ED9' }
    ]
  })
}

function fetchDetail(code) {
  const entities = entityMap()
  const raw = mock.HOLDINGS.find((h) => h.code === code)
  if (!raw) return Promise.resolve(null)
  const h = enrichHolding(raw, entities)
  // 单标的近 60 点份额序列
  const shares = []
  let s = h.shares - h.todayChangeShares * 20
  for (let i = 0; i < 60; i++) {
    s += (Math.random() - 0.4) * 0.08 + (i > 50 ? h.todayChangeShares / 10 : 0)
    shares.push({ date: `${i}`, value: +Math.max(s, 0).toFixed(2) })
  }
  return Promise.resolve({ holding: h, shareSeries: shares, meta: mock.META })
}

module.exports = {
  fetchOverview,
  fetchHoldings,
  fetchCompare,
  fetchDetail
}
