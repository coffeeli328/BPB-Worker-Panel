App({
  globalData: {
    version: '1.0.0',
    dataAsOf: '2025-11-28'
  },
  onLaunch() {
    // 预热本地缓存时间戳，便于下拉刷新判断
    try {
      const last = wx.getStorageSync('ww_last_refresh')
      this.globalData.lastRefresh = last || null
    } catch (e) {
      this.globalData.lastRefresh = null
    }
  }
})
