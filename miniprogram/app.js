const config = require('./config');

App({
  globalData: {
    user: null,
    openid: '',
    cloudReady: false
  },
  onLaunch() {
    if (!wx.cloud) {
      console.error('当前基础库不支持云开发，请升级微信或开发者工具基础库。');
      return;
    }
    wx.cloud.init({
      env: config.cloudEnvId,
      traceUser: true
    });
    this.globalData.cloudReady = config.cloudEnvId !== 'your-cloud-env-id';
  }
});
