const { callCloud, friendlyError } = require('../../utils/cloud');
Page({
  data: { stats: { total: 0, inUse: 0, idle: 0, repair: 0 }, error: '' },
  onShow() { this.loadStats(); },
  loadStats() {
    callCloud('assets', { action: 'stats' })
      .then(res => this.setData({ stats: res.stats, error: '' }))
      .catch(err => this.setData({ error: friendlyError(err) }));
  },
  goAssets() { wx.switchTab({ url: '/pages/assets/list' }); },
  goScan() { wx.switchTab({ url: '/pages/scan/scan' }); },
  goInventory() { wx.switchTab({ url: '/pages/inventory/list' }); }
});
