const api = require('../../utils/api')

Page({
  data: {
    live: false,
    fetchedAt: '',
    meta: {},
    summary: {},
    cash: {},
    todayFlows: [],
    indexBreakdown: [],
    series: {},
    legend: []
  },
  onLoad() {
    this.load()
  },
  onPullDownRefresh() {
    this.load().finally(() => wx.stopPullDownRefresh())
  },
  load() {
    wx.showNavigationBarLoading()
    return Promise.all([api.fetchOverview(), api.fetchCompare()])
      .then(([ov, cmp]) => {
        this.setData({
          live: !!ov.live,
          fetchedAt: ov.fetchedAtText || '',
          meta: ov.meta,
          summary: ov.summary,
          cash: ov.cash,
          todayFlows: ov.todayFlows,
          indexBreakdown: ov.indexBreakdown,
          series: cmp.series,
          legend: cmp.legend
        })
        try {
          wx.setStorageSync('ww_last_refresh', Date.now())
        } catch (e) {}
      })
      .catch((err) => {
        wx.showToast({ title: '行情拉取失败', icon: 'none' })
        console.error(err)
      })
      .finally(() => wx.hideNavigationBarLoading())
  },
  goDetail(e) {
    const code = e.currentTarget.dataset.code
    wx.navigateTo({ url: `/pages/detail/detail?code=${code}` })
  },
  goCompare() {
    wx.switchTab({ url: '/pages/compare/compare' })
  }
})
