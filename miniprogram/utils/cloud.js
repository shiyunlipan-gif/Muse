function callCloud(name, data) {
  return wx.cloud.callFunction({ name, data: data || {} }).then(res => {
    const result = res.result || {};
    if (result.ok === false) {
      throw new Error(result.message || '云函数返回失败');
    }
    return result;
  });
}

function friendlyError(err) {
  const message = (err && (err.errMsg || err.message)) || String(err || '未知错误');
  if (message.includes('your-cloud-env-id') || message.includes('env')) {
    return '尚未配置云环境 ID，请先按 README 完成云开发开通和配置。';
  }
  if (message.includes('FunctionName') || message.includes('not found') || message.includes('不存在')) {
    return '云函数尚未部署，请在开发者工具中右键 cloudfunctions 下的函数并选择“上传并部署”。';
  }
  return message;
}

module.exports = { callCloud, friendlyError };
