Component({
  properties: {
    series: {
      type: Object,
      value: {}
    },
    legend: {
      type: Array,
      value: []
    },
    height: {
      type: Number,
      value: 200
    }
  },
  data: {
    width: 320
  },
  observers: {
    'series, legend': function () {
      this.draw()
    }
  },
  lifetimes: {
    ready() {
      const sys = wx.getSystemInfoSync()
      this.setData({ width: sys.windowWidth - 56 }, () => this.draw())
    }
  },
  methods: {
    draw() {
      const series = this.data.series || {}
      const legend = this.data.legend || []
      if (!legend.length) return

      const query = this.createSelectorQuery()
      query
        .select('#trend')
        .fields({ node: true, size: true })
        .exec((res) => {
          if (!res || !res[0] || !res[0].node) return
          const canvas = res[0].node
          const ctx = canvas.getContext('2d')
          const dpr = wx.getSystemInfoSync().pixelRatio || 2
          const w = res[0].width
          const h = res[0].height
          canvas.width = w * dpr
          canvas.height = h * dpr
          ctx.scale(dpr, dpr)

          ctx.clearRect(0, 0, w, h)

          const pad = { t: 16, r: 12, b: 28, l: 36 }
          const keys = legend.map((l) => l.key)
          let min = Infinity
          let max = -Infinity
          keys.forEach((k) => {
            ;(series[k] || []).forEach((p) => {
              min = Math.min(min, p.value)
              max = Math.max(max, p.value)
            })
          })
          if (!isFinite(min) || !isFinite(max)) return
          const span = max - min || 1
          min -= span * 0.08
          max += span * 0.08

          const plotW = w - pad.l - pad.r
          const plotH = h - pad.t - pad.b
          const sample = series[keys[0]] || []
          const n = sample.length
          if (n < 2) return

          // grid
          ctx.strokeStyle = 'rgba(120,150,180,0.15)'
          ctx.lineWidth = 1
          for (let i = 0; i <= 4; i++) {
            const y = pad.t + (plotH * i) / 4
            ctx.beginPath()
            ctx.moveTo(pad.l, y)
            ctx.lineTo(w - pad.r, y)
            ctx.stroke()
            const val = max - ((max - min) * i) / 4
            ctx.fillStyle = '#8aa0b8'
            ctx.font = '10px sans-serif'
            ctx.textAlign = 'right'
            ctx.fillText(val.toFixed(0), pad.l - 6, y + 3)
          }

          keys.forEach((k, idx) => {
            const pts = series[k] || []
            const color = (legend[idx] && legend[idx].color) || '#3ECFBF'
            ctx.beginPath()
            ctx.strokeStyle = color
            ctx.lineWidth = 2
            pts.forEach((p, i) => {
              const x = pad.l + (plotW * i) / (n - 1)
              const y = pad.t + plotH * (1 - (p.value - min) / (max - min))
              if (i === 0) ctx.moveTo(x, y)
              else ctx.lineTo(x, y)
            })
            ctx.stroke()
          })

          // x labels
          ctx.fillStyle = '#8aa0b8'
          ctx.font = '10px sans-serif'
          ctx.textAlign = 'center'
          ;[0, Math.floor(n / 2), n - 1].forEach((i) => {
            const x = pad.l + (plotW * i) / (n - 1)
            ctx.fillText(sample[i].date, x, h - 8)
          })
        })
    }
  }
})
