const cache = new Map();
const TTL_MS = 3000;
const MAX_ENTRIES = 500;

const CACHEABLE_ROUTES = new Set([
  '/api/posts',
  '/api/notices',
  '/api/events',
  '/api/resources'
]);

export const invalidateCache = (path) => {
  for (const key of cache.keys()) {
    const cachedPath = key.split('|')[0].trim();

    if (
      cachedPath === path ||
      cachedPath.startsWith(`${path}?`)
    ) {
      cache.delete(key);
    }
  }
};

export const responseCache = (req, res, next) => {

if (
  req.method !== 'GET' ||
  !CACHEABLE_ROUTES.has(req.path) ||
  req.headers.authorization
) {
  return next();
}

  const key = `${req.originalUrl}|${req.headers.authorization || 'anonymous'}`;
  const hit = cache.get(key);
  if (hit && hit.expiresAt > Date.now()) {
    res.status(hit.status).set(hit.headers).json(hit.body);
    return;
  }
  if (hit) cache.delete(key);

  const originalJson = res.json.bind(res);
  res.json = (body) => {
  if (res.statusCode === 200) {
    if (cache.size >= MAX_ENTRIES) {
      const oldestKey = cache.keys().next().value;
      cache.delete(oldestKey);
    }

    cache.set(key, {
      body,
      status: res.statusCode,
      headers: {
        'Content-Type': 'application/json; charset=utf-8'
      },
      expiresAt: Date.now() + TTL_MS
    });
  }

  return originalJson(body);
};
  next();
};

export default responseCache;
