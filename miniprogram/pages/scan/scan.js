const { callCloud, friendlyError } = require('../../utils/cloud');
Page({
  data:{ result:'', error:'' },
  scan(){
    wx.scanCode({
      success:res=>{
        const code=(res.result||'').trim();
        this.setData({ result:code, error:'' });
        callCloud('assets',{ action:'getByCode', assetCode:code })
          .then(data=>wx.navigateTo({ url:'/pages/assets/detail?id='+data.asset._id }))
          .catch(err=>this.setData({ error:friendlyError(err) }));
      },
      fail:()=>this.setData({ error:'扫码已取消或失败，请重试。' })
    });
  }
});
