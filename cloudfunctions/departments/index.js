const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

async function getCurrentUser(openid) {
  const res = await db.collection('users').where({ openid }).limit(1).get();
  return res.data[0] || null;
}

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  const user = await getCurrentUser(OPENID);
  if (!user || user.status === 'disabled') {
    return { ok: false, message: '你尚未开通账号，请联系管理员在 users 表中添加你。' };
  }
  if ((event.action || 'list') !== 'list') return { ok: false, message: '不支持的 action' };
  const res = await db.collection('departments')
    .where({ status: 'active' })
    .orderBy('sort', 'asc')
    .limit(100)
    .get();
  return { ok: true, list: res.data };
};
