/**
 * 演示数据：基于公开季报/年报披露口径的「国家队」宽基 ETF 持仓估算。
 * 日频增减仓用主流宽基 ETF 净申购作为观察层（非官方点名）。
 * 接入真实接口时，替换 utils/api.js 即可，页面无需改动。
 */

const ENTITIES = [
  { id: 'huijin', name: '中央汇金', short: '汇金', color: '#3ECFBF' },
  { id: 'huijin_am', name: '汇金资管', short: '汇金资管', color: '#5BD6C8' },
  { id: 'csfc', name: '证金公司', short: '证金', color: '#D4A84B' },
  { id: 'guoxin', name: '国新投资', short: '国新', color: '#7B9ED9' },
  { id: 'chengtong', name: '诚通投资', short: '诚通', color: '#C47A9E' }
]

/** 主要宽基 ETF 持仓快照（亿元 / 亿份） */
const HOLDINGS = [
  {
    code: '510300',
    name: '华泰柏瑞沪深300ETF',
    index: '沪深300',
    shares: 735.13,
    marketValue: 3494.2,
    costBasis: 3180.0,
    pctOfFund: 82.76,
    entity: 'huijin',
    todayChangeShares: 0.42,
    todayChangeValue: 2.0
  },
  {
    code: '510310',
    name: '易方达沪深300ETF',
    index: '沪深300',
    shares: 558.92,
    marketValue: 2545.1,
    costBasis: 2310.0,
    pctOfFund: 84.88,
    entity: 'huijin',
    todayChangeShares: 0.18,
    todayChangeValue: 0.82
  },
  {
    code: '510330',
    name: '华夏沪深300ETF',
    index: '沪深300',
    shares: 420.28,
    marketValue: 2027.4,
    costBasis: 1850.0,
    pctOfFund: 88.62,
    entity: 'huijin_am',
    todayChangeShares: 0.11,
    todayChangeValue: 0.53
  },
  {
    code: '159919',
    name: '嘉实沪深300ETF',
    index: '沪深300',
    shares: 355.02,
    marketValue: 1714.0,
    costBasis: 1560.0,
    pctOfFund: 86.97,
    entity: 'huijin_am',
    todayChangeShares: 0.08,
    todayChangeValue: 0.39
  },
  {
    code: '510050',
    name: '华夏上证50ETF',
    index: '上证50',
    shares: 487.61,
    marketValue: 1514.3,
    costBasis: 1420.0,
    pctOfFund: 86.05,
    entity: 'huijin',
    todayChangeShares: -0.05,
    todayChangeValue: -0.16
  },
  {
    code: '510500',
    name: '南方中证500ETF',
    index: '中证500',
    shares: 142.18,
    marketValue: 1079.2,
    costBasis: 980.0,
    pctOfFund: 74.58,
    entity: 'huijin_am',
    todayChangeShares: 0.22,
    todayChangeValue: 1.67
  },
  {
    code: '512100',
    name: '南方中证1000ETF',
    index: '中证1000',
    shares: 168.4,
    marketValue: 420.6,
    costBasis: 390.0,
    pctOfFund: 74.1,
    entity: 'huijin_am',
    todayChangeShares: 0.35,
    todayChangeValue: 0.87
  },
  {
    code: '159915',
    name: '易方达创业板ETF',
    index: '创业板指',
    shares: 168.2,
    marketValue: 313.6,
    costBasis: 298.0,
    pctOfFund: 34.2,
    entity: 'huijin_am',
    todayChangeShares: 0.48,
    todayChangeValue: 0.9
  },
  {
    code: '588080',
    name: '易方达科创50ETF',
    index: '科创50',
    shares: 186.5,
    marketValue: 176.9,
    costBasis: 168.0,
    pctOfFund: 30.1,
    entity: 'huijin_am',
    todayChangeShares: 0.15,
    todayChangeValue: 0.14
  },
  {
    code: '510180',
    name: '华安上证180ETF',
    index: '上证180',
    shares: 52.4,
    marketValue: 191.3,
    costBasis: 185.0,
    pctOfFund: 89.0,
    entity: 'huijin',
    todayChangeShares: 0,
    todayChangeValue: 0
  },
  {
    code: '159845',
    name: '华夏中证1000ETF',
    index: '中证1000',
    shares: 96.3,
    marketValue: 240.8,
    costBasis: 225.0,
    pctOfFund: 84.0,
    entity: 'huijin_am',
    todayChangeShares: 0.12,
    todayChangeValue: 0.3
  },
  {
    code: '560010',
    name: '广发中证1000ETF',
    index: '中证1000',
    shares: 77.9,
    marketValue: 194.8,
    costBasis: 180.0,
    pctOfFund: 87.0,
    entity: 'huijin_am',
    todayChangeShares: 0.09,
    todayChangeValue: 0.22
  }
]

/** 剩余现金筹码估算（亿元）——演示用情景假设 */
const CASH_POOL = {
  totalBudget: 2000,
  deployed: 1684.5,
  remaining: 315.5,
  note: '情景估算：以公开增持规模与宽基 ETF 净流入推演，非官方披露'
}

function seeded(seed) {
  let s = seed
  return function next() {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

/**
 * 生成近 N 个交易日的份额/指数归一化走势（起点=100）
 */
function buildSeries(days) {
  const rnd = seeded(42)
  const team = []
  const cyb = []
  const hs300 = []
  let t = 100
  let c = 100
  let h = 100
  const start = new Date('2025-06-03T00:00:00+08:00')
  for (let i = 0; i < days; i++) {
    const d = new Date(start.getTime() + i * 86400000)
    const wd = d.getDay()
    if (wd === 0 || wd === 6) continue
    // 国家队份额：救市放量后缓步抬升
    const spike = i === 8 || i === 9 || i === 45 ? 1.8 : 0
    t += 0.08 + Math.sin(i / 11) * 0.05 + spike + (rnd() - 0.45) * 0.06
    c += -0.02 + Math.sin(i / 9) * 0.22 + (rnd() - 0.5) * 0.35
    h += 0.01 + Math.sin(i / 13) * 0.12 + (rnd() - 0.5) * 0.2
    const label = `${d.getMonth() + 1}/${d.getDate()}`
    team.push({ date: label, value: +t.toFixed(2) })
    cyb.push({ date: label, value: +c.toFixed(2) })
    hs300.push({ date: label, value: +h.toFixed(2) })
  }
  return { team, cyb, hs300 }
}

const SERIES = buildSeries(130)

/** 今日增减仓流水 */
const TODAY_FLOWS = HOLDINGS.filter((h) => h.todayChangeShares !== 0)
  .map((h) => ({
    code: h.code,
    name: h.name,
    index: h.index,
    entity: h.entity,
    changeShares: h.todayChangeShares,
    changeValue: h.todayChangeValue
  }))
  .sort((a, b) => Math.abs(b.changeValue) - Math.abs(a.changeValue))

module.exports = {
  ENTITIES,
  HOLDINGS,
  CASH_POOL,
  SERIES,
  TODAY_FLOWS,
  META: {
    asOf: '2025-11-28',
    source:
      '年报前十大持有人 + 季报单一投资者份额变动推断 + 宽基 ETF 日净申购观察层',
    disclaimer:
      '本工具为研究演示，日频「增减仓」为市场观察估算，不代表官方点名交易。'
  }
}
