(() => {
  const ENTITIES = {
    huijin: { short: '汇金', color: '#3ECFBF' },
    huijin_am: { short: '汇金资管', color: '#5BD6C8' },
    csfc: { short: '证金', color: '#D4A84B' },
    guoxin: { short: '国新', color: '#7B9ED9' },
    chengtong: { short: '诚通', color: '#C47A9E' }
  }

  const HOLDINGS = [
    { code: '510300', name: '华泰柏瑞沪深300ETF', index: '沪深300', shares: 735.13, marketValue: 3494.2, costBasis: 3180, pctOfFund: 82.76, entity: 'huijin', todayChangeShares: 0.42, todayChangeValue: 2.0 },
    { code: '510310', name: '易方达沪深300ETF', index: '沪深300', shares: 558.92, marketValue: 2545.1, costBasis: 2310, pctOfFund: 84.88, entity: 'huijin', todayChangeShares: 0.18, todayChangeValue: 0.82 },
    { code: '510330', name: '华夏沪深300ETF', index: '沪深300', shares: 420.28, marketValue: 2027.4, costBasis: 1850, pctOfFund: 88.62, entity: 'huijin_am', todayChangeShares: 0.11, todayChangeValue: 0.53 },
    { code: '159919', name: '嘉实沪深300ETF', index: '沪深300', shares: 355.02, marketValue: 1714.0, costBasis: 1560, pctOfFund: 86.97, entity: 'huijin_am', todayChangeShares: 0.08, todayChangeValue: 0.39 },
    { code: '510050', name: '华夏上证50ETF', index: '上证50', shares: 487.61, marketValue: 1514.3, costBasis: 1420, pctOfFund: 86.05, entity: 'huijin', todayChangeShares: -0.05, todayChangeValue: -0.16 },
    { code: '510500', name: '南方中证500ETF', index: '中证500', shares: 142.18, marketValue: 1079.2, costBasis: 980, pctOfFund: 74.58, entity: 'huijin_am', todayChangeShares: 0.22, todayChangeValue: 1.67 },
    { code: '512100', name: '南方中证1000ETF', index: '中证1000', shares: 168.4, marketValue: 420.6, costBasis: 390, pctOfFund: 74.1, entity: 'huijin_am', todayChangeShares: 0.35, todayChangeValue: 0.87 },
    { code: '159915', name: '易方达创业板ETF', index: '创业板指', shares: 168.2, marketValue: 313.6, costBasis: 298, pctOfFund: 34.2, entity: 'huijin_am', todayChangeShares: 0.48, todayChangeValue: 0.9 },
    { code: '588080', name: '易方达科创50ETF', index: '科创50', shares: 186.5, marketValue: 176.9, costBasis: 168, pctOfFund: 30.1, entity: 'huijin_am', todayChangeShares: 0.15, todayChangeValue: 0.14 },
    { code: '510180', name: '华安上证180ETF', index: '上证180', shares: 52.4, marketValue: 191.3, costBasis: 185, pctOfFund: 89.0, entity: 'huijin', todayChangeShares: 0, todayChangeValue: 0 },
    { code: '159845', name: '华夏中证1000ETF', index: '中证1000', shares: 96.3, marketValue: 240.8, costBasis: 225, pctOfFund: 84.0, entity: 'huijin_am', todayChangeShares: 0.12, todayChangeValue: 0.3 },
    { code: '560010', name: '广发中证1000ETF', index: '中证1000', shares: 77.9, marketValue: 194.8, costBasis: 180, pctOfFund: 87.0, entity: 'huijin_am', todayChangeShares: 0.09, todayChangeValue: 0.22 }
  ]

  const CASH = { totalBudget: 2000, deployed: 1684.5, remaining: 315.5 }
  const AS_OF = '2025-11-28'
  const LEGEND = [
    { key: 'team', name: '国家队份额', color: '#3ECFBF' },
    { key: 'cyb', name: '创业板指', color: '#D4A84B' },
    { key: 'hs300', name: '沪深300', color: '#7B9ED9' }
  ]

  function seeded(seed) {
    let s = seed
    return () => {
      s = (s * 16807) % 2147483647
      return (s - 1) / 2147483646
    }
  }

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

  const yi = (n, d = 2) => {
    if (n == null || Number.isNaN(n)) return '--'
    const abs = Math.abs(n)
    const sign = n < 0 ? '-' : ''
    // 自带单位，避免模板再拼「亿」导致「1.39万亿 亿」
    if (abs >= 10000) return `${sign}${(abs / 10000).toFixed(2)}万亿`
    return `${sign}${abs.toFixed(d)}亿`
  }
  const signed = (n, d = 2) => {
    if (n == null || Number.isNaN(n)) return '--'
    return `${n > 0 ? '+' : ''}${n.toFixed(d)}`
  }
  const pct = (n) => `${n > 0 ? '+' : ''}${n.toFixed(2)}%`
  const cls = (n) => (n > 0 ? 'up' : n < 0 ? 'down' : 'flat')

  const totalMV = HOLDINGS.reduce((s, h) => s + h.marketValue, 0)
  const totalCost = HOLDINGS.reduce((s, h) => s + h.costBasis, 0)
  const totalPnl = totalMV - totalCost
  const todayBuy = HOLDINGS.filter((h) => h.todayChangeValue > 0).reduce((s, h) => s + h.todayChangeValue, 0)
  const todaySell = HOLDINGS.filter((h) => h.todayChangeValue < 0).reduce((s, h) => s + h.todayChangeValue, 0)
  const todayNet = todayBuy + todaySell
  const flows = HOLDINGS.filter((h) => h.todayChangeShares !== 0)
    .slice()
    .sort((a, b) => Math.abs(b.todayChangeValue) - Math.abs(a.todayChangeValue))

  const byIndex = {}
  HOLDINGS.forEach((h) => {
    if (!byIndex[h.index]) byIndex[h.index] = { index: h.index, mv: 0, today: 0 }
    byIndex[h.index].mv += h.marketValue
    byIndex[h.index].today += h.todayChangeValue
  })
  const indexBreakdown = Object.values(byIndex).sort((a, b) => b.mv - a.mv)

  function drawChart(canvas, seriesMap, legend, take) {
    if (!canvas) return
    const dpr = window.devicePixelRatio || 1
    const cssW = canvas.clientWidth
    const cssH = canvas.clientHeight || 180
    canvas.width = cssW * dpr
    canvas.height = cssH * dpr
    const ctx = canvas.getContext('2d')
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, cssW, cssH)

    const pad = { t: 12, r: 18, b: 22, l: 32 }
    const sliced = {}
    legend.forEach((l) => {
      const full = seriesMap[l.key] || []
      sliced[l.key] = take > 0 ? full.slice(-take) : full.slice()
    })
    let min = Infinity
    let max = -Infinity
    legend.forEach((l) => {
      sliced[l.key].forEach((p) => {
        min = Math.min(min, p.value)
        max = Math.max(max, p.value)
      })
    })
    const span = max - min || 1
    min -= span * 0.08
    max += span * 0.08
    const plotW = cssW - pad.l - pad.r
    const plotH = cssH - pad.t - pad.b
    const sample = sliced[legend[0].key] || []
    const n = sample.length
    if (n < 2) return

    ctx.strokeStyle = 'rgba(120,150,180,0.15)'
    ctx.lineWidth = 1
    for (let i = 0; i <= 4; i++) {
      const y = pad.t + (plotH * i) / 4
      ctx.beginPath()
      ctx.moveTo(pad.l, y)
      ctx.lineTo(cssW - pad.r, y)
      ctx.stroke()
      const val = max - ((max - min) * i) / 4
      ctx.fillStyle = '#8aa0b8'
      ctx.font = '10px sans-serif'
      ctx.textAlign = 'right'
      ctx.fillText(val.toFixed(0), pad.l - 6, y + 3)
    }

    legend.forEach((l) => {
      const pts = sliced[l.key]
      ctx.beginPath()
      ctx.strokeStyle = l.color
      ctx.lineWidth = 2
      pts.forEach((p, i) => {
        const x = pad.l + (plotW * i) / (n - 1)
        const y = pad.t + plotH * (1 - (p.value - min) / (max - min))
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.stroke()
    })

    ctx.fillStyle = '#8aa0b8'
    ctx.font = '10px sans-serif'
    ctx.textAlign = 'center'
    ;[0, Math.floor(n / 2), n - 1].forEach((i) => {
      const x = pad.l + (plotW * i) / (n - 1)
      ctx.fillText(sample[i].date, x, cssH - 6)
    })
  }

  const state = { tab: 'overview', filter: 'all', range: 60 }
  const view = document.getElementById('view')
  document.getElementById('asof').textContent = `国家队宽基 ETF 观察 · 数据截至 ${AS_OF}`

  function renderOverview() {
    view.innerHTML = `
      <div class="sample-banner">当前为演示样例数据；接入基金年报/季报与 ETF 净申购源后可替换。</div>
      <div class="section-title">今日增减仓 <span class="hint">观察层 · 亿</span></div>
      <div class="panel">
        <div class="today-grid">
          <div><div class="label">净变动</div><div class="value num ${cls(todayNet)}">${signed(todayNet)}</div></div>
          <div><div class="label">增仓</div><div class="value num up">${signed(todayBuy)}</div></div>
          <div><div class="label">减仓</div><div class="value num down">${signed(todaySell)}</div></div>
        </div>
        ${flows
          .map(
            (f) => `
          <div class="flow">
            <div>
              <div class="flow-name">${f.name}</div>
              <div class="flow-meta"><span class="tag">${ENTITIES[f.entity].short}</span><span>${f.code}</span></div>
            </div>
            <div class="flow-right num ${cls(f.todayChangeValue)}">${signed(f.todayChangeValue)}亿<small>${signed(f.todayChangeShares)}亿份</small></div>
          </div>`
          )
          .join('')}
      </div>

      <div class="section-title">筹码与浮盈亏 <span class="hint">情景估算</span></div>
      <div class="stats-row">
        <div class="panel stat">
          <div class="label">剩余现金筹码</div>
          <div class="value num gold">${yi(CASH.remaining)}</div>
          <div class="bar"><i style="width:${((CASH.deployed / CASH.totalBudget) * 100).toFixed(1)}%"></i></div>
          <div class="sub">已投放 ${yi(CASH.deployed)} / 预算 ${yi(CASH.totalBudget)}</div>
        </div>
        <div class="panel stat">
          <div class="label">持仓浮盈亏</div>
          <div class="value num ${cls(totalPnl)}">${signed(totalPnl)}<span class="unit">亿</span></div>
          <div class="sub num ${cls(totalPnl)}" style="font-size:14px;font-weight:600;margin-bottom:6px">${pct((totalPnl / totalCost) * 100)}</div>
          <div class="sub">总市值 ${yi(totalMV)} · ${HOLDINGS.length} 只</div>
        </div>
      </div>

      <div class="section-title">份额 vs 指数 <span class="hint">归一化=100</span></div>
      <div class="panel">
        <div class="legend">${LEGEND.map((l) => `<span><i class="dot" style="background:${l.color}"></i>${l.name}</span>`).join('')}</div>
        <canvas class="chart" id="ov-chart"></canvas>
      </div>

      <div class="section-title">按跟踪指数</div>
      <div class="panel">
        ${indexBreakdown
          .map((x) => {
            const w = ((x.mv / totalMV) * 100).toFixed(1)
            return `<div class="idx-row">
              <div>${x.index}</div>
              <div class="idx-bar"><i style="width:${w}%"></i></div>
              <div class="idx-nums"><div class="num">${yi(x.mv)}</div><div class="num ${cls(x.today)}">${signed(x.today)}</div></div>
            </div>`
          })
          .join('')}
      </div>
    `
    requestAnimationFrame(() => drawChart(document.getElementById('ov-chart'), SERIES, LEGEND, 60))
  }

  function filteredHoldings() {
    if (state.filter === 'all') return HOLDINGS
    if (state.filter === 'huijin_group') return HOLDINGS.filter((h) => h.entity === 'huijin' || h.entity === 'huijin_am')
    return HOLDINGS.filter((h) => h.entity === state.filter)
  }

  function renderHoldings() {
    const list = filteredHoldings().slice().sort((a, b) => b.marketValue - a.marketValue)
    const sum = list.reduce((s, h) => s + h.marketValue, 0)
    view.innerHTML = `
      <div class="chips">
        <button class="chip ${state.filter === 'all' ? 'on' : ''}" data-f="all">全部</button>
        <button class="chip ${state.filter === 'huijin_group' ? 'on' : ''}" data-f="huijin_group">汇金系</button>
        <button class="chip ${state.filter === 'csfc' ? 'on' : ''}" data-f="csfc">证金</button>
        <button class="chip ${state.filter === 'guoxin' ? 'on' : ''}" data-f="guoxin">国新</button>
        <button class="chip ${state.filter === 'chengtong' ? 'on' : ''}" data-f="chengtong">诚通</button>
      </div>
      <div class="muted" style="font-size:12px;margin-bottom:10px">共 ${list.length} 只 · 市值合计 ${yi(sum)}</div>
      ${
        list.length
          ? list
              .map((h) => {
                const pnl = h.marketValue - h.costBasis
                const e = ENTITIES[h.entity]
                return `<div class="panel hold">
              <div class="hold-top">
                <div>
                  <div class="hold-name">${h.name}</div>
                  <div class="hold-meta"><span class="tag" style="color:${e.color};background:${e.color}22">${e.short}</span><span>${h.code}</span><span>${h.index}</span></div>
                </div>
                <div>
                  <div class="hold-mv num">${yi(h.marketValue)}</div>
                  <div class="hold-pnl num ${cls(pnl)}">${signed(pnl)} · ${pct((pnl / h.costBasis) * 100)}</div>
                </div>
              </div>
              <div class="hold-metrics">
                <div><div class="mlabel">持仓份额</div><div class="mval num">${h.shares.toFixed(2)}亿份</div></div>
                <div><div class="mlabel">占基金</div><div class="mval num">${h.pctOfFund}%</div></div>
                <div><div class="mlabel">今日</div><div class="mval num ${cls(h.todayChangeValue)}">${signed(h.todayChangeValue)}亿</div></div>
              </div>
            </div>`
              })
              .join('')
          : '<div class="panel muted" style="text-align:center;padding:40px 12px">该主体暂无演示持仓数据</div>'
      }
    `
    view.querySelectorAll('[data-f]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filter = btn.getAttribute('data-f')
        renderHoldings()
      })
    })
  }

  function renderCompare() {
    const take = state.range
    const stats = LEGEND.map((l) => {
      const full = SERIES[l.key]
      const arr = take > 0 ? full.slice(-take) : full.slice()
      const change = ((arr[arr.length - 1].value - arr[0].value) / arr[0].value) * 100
      return { ...l, change }
    })
    view.innerHTML = `
      <div class="brand" style="font-size:22px;margin-bottom:4px">份额走势<span style="color:var(--accent)">对比</span></div>
      <div class="muted" style="font-size:12px;margin-bottom:12px">国家队宽基持仓份额 vs 创业板指 / 沪深300</div>
      <div class="chips">
        <button class="chip ${state.range === 20 ? 'on' : ''}" data-r="20">近1月</button>
        <button class="chip ${state.range === 60 ? 'on' : ''}" data-r="60">近3月</button>
        <button class="chip ${state.range === 0 ? 'on' : ''}" data-r="0">全部</button>
      </div>
      <div class="panel">
        <div class="legend">${LEGEND.map((l) => `<span><i class="dot" style="background:${l.color}"></i>${l.name}</span>`).join('')}</div>
        <canvas class="chart" id="cmp-chart" style="height:220px"></canvas>
      </div>
      <div class="section-title">区间表现</div>
      <div class="panel">
        ${stats
          .map(
            (s) => `<div class="stat-row"><div class="left"><i class="dot" style="background:${s.color}"></i>${s.name}</div><div class="num ${cls(s.change)}">${pct(s.change)}</div></div>`
          )
          .join('')}
      </div>
      <div class="section-title">怎么读这张图</div>
      <div class="panel tips">
        · 国家队曲线上升 = 宽基 ETF 持仓份额合计增加<br/>
        · 创业板指 / 沪深300 为价格指数，便于对照相对强弱<br/>
        · 日频份额变动来自市场观察层，季报/年报才有具名确认
      </div>
    `
    view.querySelectorAll('[data-r]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.range = Number(btn.getAttribute('data-r'))
        renderCompare()
      })
    })
    requestAnimationFrame(() => drawChart(document.getElementById('cmp-chart'), SERIES, LEGEND, state.range))
  }

  function render() {
    if (state.tab === 'overview') renderOverview()
    else if (state.tab === 'holdings') renderHoldings()
    else renderCompare()
  }

  document.getElementById('tabs').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-tab]')
    if (!btn) return
    state.tab = btn.getAttribute('data-tab')
    document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('on', t === btn))
    render()
  })

  window.addEventListener('resize', () => {
    if (state.tab === 'overview') drawChart(document.getElementById('ov-chart'), SERIES, LEGEND, 60)
    if (state.tab === 'compare') drawChart(document.getElementById('cmp-chart'), SERIES, LEGEND, state.range)
  })

  render()
})()
