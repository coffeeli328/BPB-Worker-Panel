const api = require('../../utils/api')
const { formatYi } = require('../../utils/format')

Page({
  data: {
    holding: null,
    chartSeries: {},
    chartLegend: [{ key: 'shares', name: '持仓份额(亿份)', color: '#3ECFBF' }]
  },
  onLoad(query) {
    const code = (query && query.code) || ''
    api.fetchDetail(code).then((res) => {
      if (!res) {
        this.setData({ holding: null })
        return
      }
      const holding = {
        ...res.holding,
        costText: formatYi(res.holding.costBasis)
      }
      wx.setNavigationBarTitle({ title: holding.name })
      this.setData({
        holding,
        chartSeries: { shares: res.shareSeries }
      })
    })
  }
})
