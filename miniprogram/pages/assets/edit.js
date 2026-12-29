const { callCloud, friendlyError } = require('../../utils/cloud');
Page({
  data:{
    form:{ name:'', assetCode:'', category:'', model:'', serialNo:'', departmentId:'', departmentName:'', location:'', purchaseDate:'', originalValue:'', status:'idle', remark:'' },
    departments:[], deptIndex:0, saving:false, error:'',
    statusIndex:0,
    statusOptions:[{label:'闲置',value:'idle'},{label:'在用',value:'in_use'},{label:'维修中',value:'repair'},{label:'借出',value:'borrowed'},{label:'已报废',value:'scrapped'}]
  },
  onLoad(options){
    this.loadDepartments();
    if(options.id) this.loadAsset(options.id);
  },
  loadDepartments(){
    callCloud('departments',{ action:'list' })
      .then(res=>this.setData({ departments:res.list||[] }))
      .catch(err=>this.setData({ error:friendlyError(err) }));
  },
  loadAsset(id){
    callCloud('assets',{ action:'get', id })
      .then(res=>{
        const asset=res.asset||{};
        const statusIndex=Math.max(0,this.data.statusOptions.findIndex(s=>s.value===asset.status));
        this.setData({ form:{...this.data.form,...asset}, statusIndex });
      })
      .catch(err=>this.setData({ error:friendlyError(err) }));
  },
  onInput(e){ this.setData({ ['form.'+e.currentTarget.dataset.field]:e.detail.value }); },
  onDeptChange(e){
    const deptIndex=Number(e.detail.value); const dept=this.data.departments[deptIndex]||{};
    this.setData({ deptIndex, 'form.departmentId':dept._id||'', 'form.departmentName':dept.name||'' });
  },
  onDateChange(e){ this.setData({ 'form.purchaseDate':e.detail.value }); },
  onStatusChange(e){
    const statusIndex=Number(e.detail.value);
    this.setData({ statusIndex, 'form.status':this.data.statusOptions[statusIndex].value });
  },
  save(){
    if(!this.data.form.name.trim()){ wx.showToast({ title:'请填写资产名称', icon:'none' }); return; }
    this.setData({ saving:true, error:'' });
    const payload={...this.data.form, originalValue:this.data.form.originalValue===''?null:Number(this.data.form.originalValue)};
    callCloud('assets',{ action:payload._id?'update':'create', id:payload._id, asset:payload })
      .then(()=>{ wx.showToast({ title:'保存成功' }); setTimeout(()=>wx.navigateBack(),600); })
      .catch(err=>this.setData({ error:friendlyError(err) }))
      .finally(()=>this.setData({ saving:false }));
  }
});
