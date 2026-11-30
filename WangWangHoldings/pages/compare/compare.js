const api = require('../../utils/api')
const { formatPct, pnlClass } = require('../../utils/format')

const RANGES = [
  { id: 20, label: '近1月' },
  { id: 60, label: '近3月' },
  { id: 0, label: '全部' }
]

Page({
  data: {
    ranges: RANGES,
    range: 60,
    legend: [],
    series: {},
    sliced: {},
    stats: [],
    meta: {}
  },
  onLoad() {
    api.fetchCompare().then((res) => {
      this.setData({ legend: res.legend, series: res.series, meta: res.meta }, () =>
        this.applyRange()
      )
    })
  },
  onRange(e) {
    this.setData({ range: Number(e.currentTarget.dataset.id) }, () => this.applyRange())
  },
  applyRange() {
    const { series, legend, range } = this.data
    const sliced = {}
    const stats = []
    legend.forEach((leg) => {
      const full = series[leg.key] || []
      const arr = range > 0 ? full.slice(-range) : full.slice()
      sliced[leg.key] = arr
      if (arr.length >= 2) {
        const change = ((arr[arr.length - 1].value - arr[0].value) / arr[0].value) * 100
        stats.push({
          key: leg.key,
          name: leg.name,
          color: leg.color,
          changeText: formatPct(change),
          cls: pnlClass(change)
        })
      }
    })
    this.setData({ sliced, stats })
  }
})
