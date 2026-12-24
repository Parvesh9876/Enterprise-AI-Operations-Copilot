export function errorHandler(err, req, res, _next) {
  const status = err.statusCode || err.status || 500;
  const code = err.code || (status === 400 ? 'VALIDATION_ERROR' : 'INTERNAL_ERROR');
  const message =
    status >= 500 ? 'An unexpected server error occurred.' : err.message || 'Request failed.';

  if (status >= 500) {
    console.error(`[${req.requestId}]`, err.message);
  }

  res.status(status).json({
    error: {
      code,
      message,
      requestId: req.requestId || 'unknown'
    }
  });
}
