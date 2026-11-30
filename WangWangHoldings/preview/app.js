(() => {
  const API = 'http://127.0.0.1:8787'
  const view = document.getElementById('view')
  const state = { tab: 'overview', filter: 'all', range: 60, overview: null, compare: null }

  const yi = (n) => {
    if (n == null || Number.isNaN(n)) return '--'
    const abs = Math.abs(n)
    const sign = n < 0 ? '-' : ''
    if (abs >= 10000) return `${sign}${(abs / 10000).toFixed(2)}万亿`
    return `${sign}${abs.toFixed(2)}亿`
  }
  const signed = (n) => (n == null ? '--' : `${n > 0 ? '+' : ''}${n.toFixed(2)}`)
  const pct = (n) => (n == null ? '--' : `${n > 0 ? '+' : ''}${n.toFixed(2)}%`)
  const cls = (n) => (n > 0 ? 'up' : n < 0 ? 'down' : 'flat')

  async function get(path) {
    const res = await fetch(`${API}${path}`, { cache: 'no-store' })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return res.json()
  }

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
    Object.values(sliced).forEach((pts) => pts.forEach((p) => {
      min = Math.min(min, p.value)
      max = Math.max(max, p.value)
    }))
    if (!isFinite(min) || !isFinite(max)) return
    const span = max - min || 1
    min -= span * 0.08
    max += span * 0.08
    const sample = sliced[legend[0].key] || []
    const n = sample.length
    if (n < 2) return
    const plotW = cssW - pad.l - pad.r
    const plotH = cssH - pad.t - pad.b
    ctx.strokeStyle = 'rgba(120,150,180,0.15)'
    for (let i = 0; i <= 4; i++) {
      const y = pad.t + (plotH * i) / 4
      ctx.beginPath()
      ctx.moveTo(pad.l, y)
      ctx.lineTo(cssW - pad.r, y)
      ctx.stroke()
      ctx.fillStyle = '#8aa0b8'
      ctx.font = '10px sans-serif'
      ctx.textAlign = 'right'
      ctx.fillText((max - ((max - min) * i) / 4).toFixed(0), pad.l - 6, y + 3)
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
    ctx.textAlign = 'center'
    ;[0, Math.floor(n / 2), n - 1].forEach((i) => {
      ctx.fillText(sample[i].date, pad.l + (plotW * i) / (n - 1), cssH - 6)
    })
  }

  function renderOverview() {
    const ov = state.overview
    if (!ov) return
    const s = ov.summary
    document.getElementById('asof').textContent =
      `真实行情 · ${ov.fetchedAtText || ''} · 披露占比截至 ${ov.meta.disclosureAsOf || ''}`
    view.innerHTML = `
      <div class="sample-banner">真实行情（腾讯）+ 年报披露持仓占比；现金筹码公开未披露。下拉刷新页面即可更新。</div>
      <div class="section-title">今日变动 <span class="hint">${s.todayMetricLabel || '相对昨收市值波动'} · 亿</span></div>
      <div class="panel">
        <div class="today-grid">
          <div><div class="label">净变动</div><div class="value num ${cls(s.todayNet)}">${signed(s.todayNet)}</div></div>
          <div><div class="label">上涨侧</div><div class="value num up">${signed(s.todayBuy)}</div></div>
          <div><div class="label">下跌侧</div><div class="value num down">${signed(s.todaySell)}</div></div>
        </div>
        ${(ov.todayFlows || []).map((f) => `
          <div class="flow">
            <div>
              <div class="flow-name">${f.name}</div>
              <div class="flow-meta"><span class="tag">${f.entityShort}</span><span>${f.code}</span><span>${signed(f.changePct)}%</span></div>
            </div>
            <div class="flow-right num ${cls(f.todayChangeValue)}">${signed(f.todayChangeValue)}亿<small>${yi(f.marketValue)} · ${f.price}</small></div>
          </div>`).join('')}
      </div>
      <div class="section-title">筹码与浮盈亏</div>
      <div class="stats-row">
        <div class="panel stat">
          <div class="label">剩余现金筹码</div>
          <div class="value num gold">${ov.cash.remainingText || '未披露'}</div>
          <div class="sub">${ov.cash.note || ''}</div>
        </div>
        <div class="panel stat">
          <div class="label">持仓浮盈亏</div>
          <div class="value num ${cls(s.totalPnl)}">${signed(s.totalPnl)}<span class="unit">亿</span></div>
          <div class="sub num ${cls(s.totalPnl)}" style="font-size:14px;font-weight:600;margin-bottom:6px">${pct(s.totalPnlPct)}</div>
          <div class="sub">总市值 ${yi(s.totalMV)} · ${s.holdingCount} 只</div>
        </div>
      </div>
      <div class="section-title">份额市值 vs 指数 <span class="hint">归一化=100</span></div>
      <div class="panel">
        <div class="legend">${(state.compare.legend || []).map((l) => `<span><i class="dot" style="background:${l.color}"></i>${l.name}</span>`).join('')}</div>
        <canvas class="chart" id="ov-chart"></canvas>
      </div>
      <div class="section-title">按跟踪指数</div>
      <div class="panel">
        ${(ov.indexBreakdown || []).map((x) => `
          <div class="idx-row">
            <div>${x.index}</div>
            <div class="idx-bar"><i style="width:${x.weight}%"></i></div>
            <div class="idx-nums"><div class="num">${yi(x.mv)}</div><div class="num ${cls(x.today)}">${signed(x.today)}</div></div>
          </div>`).join('')}
      </div>
      <div class="muted" style="font-size:11px;margin-top:12px;line-height:1.6">${ov.meta.disclaimer || ''}</div>
    `
    requestAnimationFrame(() => drawChart(document.getElementById('ov-chart'), state.compare.series, state.compare.legend, 60))
  }

  function renderHoldings() {
    const list = (state.overview.holdings || []).filter((h) => {
      if (state.filter === 'all') return true
      if (state.filter === 'huijin_group') return h.entity === 'huijin' || h.entity === 'huijin_am'
      return h.entity === state.filter
    })
    const sum = list.reduce((s, h) => s + h.marketValue, 0)
    view.innerHTML = `
      <div class="chips">
        <button class="chip ${state.filter === 'all' ? 'on' : ''}" data-f="all">全部</button>
        <button class="chip ${state.filter === 'huijin_group' ? 'on' : ''}" data-f="huijin_group">汇金系</button>
        <button class="chip ${state.filter === 'csfc' ? 'on' : ''}" data-f="csfc">证金</button>
      </div>
      <div class="muted" style="font-size:12px;margin-bottom:10px">共 ${list.length} 只 · 市值合计 ${yi(sum)}</div>
      ${list.map((h) => `
        <div class="panel hold">
          <div class="hold-top">
            <div>
              <div class="hold-name">${h.name}</div>
              <div class="hold-meta"><span class="tag">${h.entityShort}</span><span>${h.code}</span><span>${h.index}</span><span class="num ${cls(h.changePct)}">${signed(h.changePct)}%</span></div>
            </div>
            <div>
              <div class="hold-mv num">${yi(h.marketValue)}</div>
              <div class="hold-pnl num ${cls(h.pnl)}">${signed(h.pnl)} · ${pct(h.pnlPct)}</div>
            </div>
          </div>
          <div class="hold-metrics">
            <div><div class="mlabel">持仓份额</div><div class="mval num">${h.shares.toFixed(2)}亿份</div></div>
            <div><div class="mlabel">占基金</div><div class="mval num">${h.pctOfFund}%</div></div>
            <div><div class="mlabel">现价</div><div class="mval num">${h.price}</div></div>
          </div>
        </div>`).join('') || '<div class="panel muted" style="text-align:center;padding:40px 12px">该主体暂无年报可映射持仓</div>'}
    `
    view.querySelectorAll('[data-f]').forEach((btn) => btn.addEventListener('click', () => {
      state.filter = btn.getAttribute('data-f')
      renderHoldings()
    }))
  }

  function renderCompare() {
    const cmp = state.compare
    const take = state.range
    const stats = (cmp.legend || []).map((l) => {
      const full = cmp.series[l.key] || []
      const arr = take > 0 ? full.slice(-take) : full.slice()
      const change = arr.length >= 2 ? ((arr.at(-1).value - arr[0].value) / arr[0].value) * 100 : 0
      return { ...l, change }
    })
    view.innerHTML = `
      <div class="brand" style="font-size:22px;margin-bottom:4px">份额走势<span style="color:var(--accent)">对比</span></div>
      <div class="muted" style="font-size:12px;margin-bottom:12px">真实行情日K · 国家队为年报占比加权</div>
      <div class="chips">
        <button class="chip ${state.range === 20 ? 'on' : ''}" data-r="20">近1月</button>
        <button class="chip ${state.range === 60 ? 'on' : ''}" data-r="60">近3月</button>
        <button class="chip ${state.range === 0 ? 'on' : ''}" data-r="0">全部</button>
      </div>
      <div class="panel">
        <div class="legend">${cmp.legend.map((l) => `<span><i class="dot" style="background:${l.color}"></i>${l.name}</span>`).join('')}</div>
        <canvas class="chart" id="cmp-chart" style="height:220px"></canvas>
      </div>
      <div class="section-title">区间表现</div>
      <div class="panel">
        ${stats.map((s) => `<div class="stat-row"><div class="left"><i class="dot" style="background:${s.color}"></i>${s.name}</div><div class="num ${cls(s.change)}">${pct(s.change)}</div></div>`).join('')}
      </div>
    `
    view.querySelectorAll('[data-r]').forEach((btn) => btn.addEventListener('click', () => {
      state.range = Number(btn.getAttribute('data-r'))
      renderCompare()
    }))
    requestAnimationFrame(() => drawChart(document.getElementById('cmp-chart'), cmp.series, cmp.legend, state.range))
  }

  function render() {
    if (!state.overview || !state.compare) {
      view.innerHTML = '<div class="panel muted">正在拉取真实行情…</div>'
      return
    }
    if (state.tab === 'overview') renderOverview()
    else if (state.tab === 'holdings') renderHoldings()
    else renderCompare()
  }

  async function refresh() {
    view.innerHTML = '<div class="panel muted">正在拉取真实行情…</div>'
    try {
      const [overview, compare] = await Promise.all([get('/api/overview'), get('/api/compare')])
      state.overview = overview
      state.compare = compare
      render()
    } catch (e) {
      view.innerHTML = `<div class="panel" style="color:#e85d5d">行情拉取失败：${e.message}<br/><span class="muted">请确认已启动 WangWangHoldings/api/server.py（8787）</span></div>`
    }
  }

  document.getElementById('tabs').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-tab]')
    if (!btn) return
    state.tab = btn.getAttribute('data-tab')
    document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('on', t === btn))
    render()
  })

  refresh()
  setInterval(refresh, 60_000)
})()
