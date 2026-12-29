const { callCloud, friendlyError } = require('../../utils/cloud');
Page({
  data:{ user:null, openid:'', loading:false, error:'' },
  onShow(){ this.loadUser(); },
  loadUser(){
    this.setData({ loading:true, error:'' });
    callCloud('login',{})
      .then(res=>{
        const app=getApp(); app.globalData.user=res.user; app.globalData.openid=res.openid;
        this.setData({ user:res.user, openid:res.openid, loading:false });
      })
      .catch(err=>this.setData({ loading:false, error:friendlyError(err) }));
  }
});
