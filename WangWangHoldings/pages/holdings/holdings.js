const api = require('../../utils/api')
const { formatYi } = require('../../utils/format')

Page({
  data: {
    filter: 'all',
    entities: [],
    list: [],
    totalMvText: '--'
  },
  onLoad() {
    this.load()
  },
  onPullDownRefresh() {
    this.load().finally(() => wx.stopPullDownRefresh())
  },
  onFilter(e) {
    const id = e.currentTarget.dataset.id
    this.setData({ filter: id }, () => this.load())
  },
  load() {
    return api.fetchHoldings(this.data.filter).then((res) => {
      const total = res.list.reduce((s, h) => s + h.marketValue, 0)
      this.setData({
        entities: res.entities,
        list: res.list,
        totalMvText: formatYi(total)
      })
    })
  },
  goDetail(e) {
    wx.navigateTo({ url: `/pages/detail/detail?code=${e.currentTarget.dataset.code}` })
  }
})
