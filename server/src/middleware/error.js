export function notFound(req, res) {
  res.status(404).json({ code: 'NOT_FOUND', message: `接口不存在: ${req.method} ${req.path}` });
}

export function errorHandler(err, req, res, _next) {
  if (err.name === 'ValidationError') {
    const details = Object.fromEntries(
      Object.entries(err.errors || {}).map(([k, v]) => [k, v.message])
    );
    return res.status(400).json({ code: 'VALIDATION_ERROR', message: '数据校验失败', details });
  }
  if (err.code === 11000) {
    return res.status(409).json({ code: 'DUPLICATE', message: '唯一字段重复', details: err.keyValue });
  }
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({ code: 'INVALID_TOKEN', message: '登录已失效，请重新登录' });
  }
  const status = err.status || 500;
  if (status >= 500) console.error('[error]', err);
  res.status(status).json({ code: err.code || 'INTERNAL_ERROR', message: err.message || '服务器错误' });
}
