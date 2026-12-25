const cache = new Map();
const TTL_MS = 3000;
const MAX_ENTRIES = 500;

export const responseCache = (req, res, next) => {
  if (req.method !== 'GET' || req.path.includes('/media') || req.path.includes('/file')) return next();

  const key = `${req.originalUrl}|${req.headers.authorization || 'anonymous'}`;
  const hit = cache.get(key);
  if (hit && hit.expiresAt > Date.now()) {
    res.status(hit.status).set(hit.headers).json(hit.body);
    return;
  }
  if (hit) cache.delete(key);

  const originalJson = res.json.bind(res);
  res.json = (body) => {
    if (cache.size >= MAX_ENTRIES) {
      const oldestKey = cache.keys().next().value;
      cache.delete(oldestKey);
    }
    cache.set(key, {
      body,
      status: res.statusCode,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      expiresAt: Date.now() + TTL_MS
    });
    return originalJson(body);
  };
  next();
};

export default responseCache;
