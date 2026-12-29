const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async () => {
  const { OPENID } = cloud.getWXContext();
  if (!OPENID) return { ok: false, message: '无法获取 openid，请从小程序端调用。' };
  const res = await db.collection('users').where({ openid: OPENID }).limit(1).get();
  const user = res.data[0] || null;
  return {
    ok: true,
    openid: OPENID,
    isRegistered: Boolean(user),
    user: user ? {
      _id: user._id,
      name: user.name,
      role: user.role,
      departmentId: user.departmentId || '',
      departmentName: user.departmentName || '',
      status: user.status || 'active'
    } : null
  };
};
