const { callCloud, friendlyError } = require('../../utils/cloud');
const STATUS_TEXT = { idle:'闲置', in_use:'在用', repair:'维修中', scrapped:'已报废', borrowed:'借出' };
Page({
  data: {
    keyword:'', assets:[], loading:false, error:'',
    statusIndex:0,
    statusOptions:[{label:'全部',value:''},{label:'在用',value:'in_use'},{label:'闲置',value:'idle'},{label:'维修中',value:'repair'},{label:'借出',value:'borrowed'},{label:'已报废',value:'scrapped'}]
  },
  onShow(){ this.loadAssets(); },
  onKeyword(e){ this.setData({ keyword:e.detail.value }); },
  onStatusChange(e){ this.setData({ statusIndex:Number(e.detail.value) }, () => this.loadAssets()); },
  loadAssets(){
    this.setData({ loading:true, error:'' });
    callCloud('assets', { action:'list', keyword:this.data.keyword, status:this.data.statusOptions[this.data.statusIndex].value, page:1, pageSize:50 })
      .then(res => this.setData({ assets:(res.list||[]).map(a=>({...a,statusText:STATUS_TEXT[a.status]||a.status||'未知'})), loading:false }))
      .catch(err => this.setData({ assets:[], loading:false, error:friendlyError(err) }));
  },
  addAsset(){ wx.navigateTo({ url:'/pages/assets/edit' }); },
  openDetail(e){ wx.navigateTo({ url:'/pages/assets/detail?id='+e.currentTarget.dataset.id }); }
});
