import crypto from 'node:crypto';

export function requestIdMiddleware(req, res, next) {
  const incoming = req.header('x-request-id');
  const requestId = incoming && incoming.length <= 100 ? incoming : crypto.randomUUID();
  req.requestId = requestId;
  res.setHeader('x-request-id', requestId);
  next();
}
