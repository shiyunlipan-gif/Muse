const { callCloud, friendlyError } = require('../../utils/cloud');
Page({
  data:{ id:'', asset:null, loading:false, error:'' },
  onLoad(options){ this.setData({ id:options.id||'' }); this.loadAsset(); },
  onShow(){ if(this.data.id) this.loadAsset(); },
  loadAsset(){
    if(!this.data.id){ this.setData({ error:'缺少资产 ID，请从资产列表或扫码进入。' }); return; }
    this.setData({ loading:true, error:'' });
    callCloud('assets',{ action:'get', id:this.data.id })
      .then(res=>this.setData({ asset:res.asset, loading:false }))
      .catch(err=>this.setData({ loading:false, error:friendlyError(err) }));
  },
  editAsset(){ wx.navigateTo({ url:'/pages/assets/edit?id='+this.data.id }); }
});
