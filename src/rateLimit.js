const hits = new Map();

// Express middleware: max requests per window per IP
export function rateLimit(name, max, windowMs) {
  return (req, res, next) => {
    const key = `${name}:${req.ip}`;
    const now = Date.now();
    const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
    arr.push(now);
    hits.set(key, arr);
    if (hits.size > 5000) hits.clear();
    if (arr.length > max) {
      return res.status(429).json({
        ok: false,
        error: 'Too many requests, try again later.',
        reply: 'Too many messages, please wait a moment.',
      });
    }
    next();
  };
}