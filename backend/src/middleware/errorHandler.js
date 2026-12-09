function notFoundHandler(req, res) {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
}

function errorHandler(err, _req, res, _next) {
  const status = err.statusCode || 500;
  const message = err.message || 'Internal server error';
  if (status >= 500) {
    console.error('[ServerError]', message);
  }
  res.status(status).json({
    success: false,
    message,
    code: err.code || 'SERVER_ERROR',
  });
}

module.exports = { notFoundHandler, errorHandler };
