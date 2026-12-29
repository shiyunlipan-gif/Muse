const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

const ADMIN_ROLES = ['super_admin', 'asset_admin'];
const EDITABLE_FIELDS = ['assetCode','name','category','model','serialNo','departmentId','departmentName','location','custodianId','custodianName','purchaseDate','originalValue','status','photoFileIds','remark'];

async function getCurrentUser(openid) {
  const res = await db.collection('users').where({ openid }).limit(1).get();
  return res.data[0] || null;
}

function scopeWhere(user) {
  if (ADMIN_ROLES.includes(user.role)) return {};
  if (user.role === 'dept_manager') return { departmentId: user.departmentId || '__none__' };
  // employee：只看本人保管的资产
  return { custodianId: user._id };
}

function canAccess(user, asset) {
  if (!asset) return false;
  if (ADMIN_ROLES.includes(user.role)) return true;
  if (user.role === 'dept_manager') return asset.departmentId === user.departmentId;
  return asset.custodianId === user._id;
}

function pickAsset(input) {
  const out = {};
  EDITABLE_FIELDS.forEach(key => {
    if (input && input[key] !== undefined) out[key] = input[key];
  });
  if (out.originalValue !== undefined && out.originalValue !== null) out.originalValue = Number(out.originalValue);
  return out;
}

function generateAssetCode() {
  const now = new Date();
  const y = now.getFullYear();
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `FA-${y}-${rand}`;
}

async function writeLog(assetId, action, user, detail) {
  await db.collection('asset_logs').add({
    data: {
      assetId,
      action,
      operatorId: user._id,
      operatorName: user.name || '',
      detail: detail || {},
      createdAt: db.serverDate()
    }
  });
}

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  const user = await getCurrentUser(OPENID);
  if (!user || user.status === 'disabled') {
    return { ok: false, message: '你尚未开通账号，请联系管理员在 users 表中添加你。' };
  }

  const action = event.action || 'list';

  if (action === 'stats') {
    const where = scopeWhere(user);
    const [total, inUse, idle, repair] = await Promise.all([
      db.collection('assets').where(where).count(),
      db.collection('assets').where({ ...where, status: 'in_use' }).count(),
      db.collection('assets').where({ ...where, status: 'idle' }).count(),
      db.collection('assets').where({ ...where, status: 'repair' }).count()
    ]);
    return { ok: true, stats: { total: total.total, inUse: inUse.total, idle: idle.total, repair: repair.total } };
  }

  if (action === 'list') {
    const page = Math.max(1, Number(event.page || 1));
    const pageSize = Math.min(100, Math.max(1, Number(event.pageSize || 20)));
    const where = { ...scopeWhere(user) };
    if (event.status) where.status = event.status;
    if (event.category) where.category = event.category;
    if (event.departmentId && ADMIN_ROLES.includes(user.role)) where.departmentId = event.departmentId;
    if (event.keyword) {
      const regex = db.RegExp({ regexp: String(event.keyword).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), options: 'i' });
      where.name = regex;
      // 骨架版先按名称模糊搜索；正式版可扩展为名称/编号/型号多字段搜索。
    }
    const totalRes = await db.collection('assets').where(where).count();
    const res = await db.collection('assets').where(where)
      .orderBy('updatedAt', 'desc')
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .get();
    return { ok: true, list: res.data, total: totalRes.total, page, pageSize };
  }

  if (action === 'get' || action === 'getByCode') {
    let asset = null;
    if (action === 'get') {
      const res = await db.collection('assets').doc(event.id).get().catch(() => null);
      asset = res && res.data;
    } else {
      const res = await db.collection('assets').where({ assetCode: event.assetCode }).limit(1).get();
      asset = res.data[0] || null;
    }
    if (!asset) return { ok: false, message: '未找到该资产。' };
    if (!canAccess(user, asset)) return { ok: false, message: '你没有权限查看该资产。' };
    return { ok: true, asset };
  }

  if (action === 'create') {
    if (!ADMIN_ROLES.includes(user.role)) return { ok: false, message: '只有超级管理员或资产管理员可以新增资产。' };
    const data = pickAsset(event.asset || {});
    if (!data.name) return { ok: false, message: '资产名称必填。' };
    if (!data.assetCode) data.assetCode = generateAssetCode();
    const exists = await db.collection('assets').where({ assetCode: data.assetCode }).count();
    if (exists.total > 0) return { ok: false, message: '资产编号已存在，请更换编号。' };
    data.status = data.status || 'idle';
    data.createdBy = user._id;
    data.createdAt = db.serverDate();
    data.updatedAt = db.serverDate();
    const res = await db.collection('assets').add({ data });
    await writeLog(res._id, 'create', user, { assetCode: data.assetCode, name: data.name });
    return { ok: true, id: res._id, assetCode: data.assetCode };
  }

  if (action === 'update') {
    if (!ADMIN_ROLES.includes(user.role)) return { ok: false, message: '只有超级管理员或资产管理员可以编辑资产。' };
    if (!event.id) return { ok: false, message: '缺少资产 id。' };
    const data = pickAsset(event.asset || {});
    delete data.assetCode; // 编号创建后不建议修改，避免二维码标签失效
    data.updatedAt = db.serverDate();
    await db.collection('assets').doc(event.id).update({ data });
    await writeLog(event.id, 'update', user, data);
    return { ok: true, id: event.id };
  }

  return { ok: false, message: '不支持的 action：' + action };
};
