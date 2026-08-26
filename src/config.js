import 'dotenv/config';

/**
 * Parses "name:key,name2:key2" into a Map<key, name>.
 * The name is only used for attribution in logs — never trust it for authorization.
 */
function parseApiKeys(raw) {
  const map = new Map();
  if (!raw) return map;
  for (const pair of raw.split(',')) {
    const trimmed = pair.trim();
    if (!trimmed) continue;
    const [name, key] = trimmed.split(':');
    if (!name || !key) {
      throw new Error(`Invalid API_KEYS entry: "${trimmed}". Expected format "name:key".`);
    }
    map.set(key, name);
  }
  return map;
}

function parseOrigins(raw) {
  if (!raw) return [];
  return raw
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
}

export const config = {
  port: Number(process.env.PORT) || 3030,
  nodeEnv: process.env.NODE_ENV || 'development',
  apiKeys: parseApiKeys(process.env.API_KEYS),
  corsAllowedOrigins: parseOrigins(process.env.CORS_ALLOWED_ORIGINS),
  captchaTtlSeconds: Number(process.env.CAPTCHA_TTL_SECONDS) || 300,
  rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 60_000,
  rateLimitMax: Number(process.env.RATE_LIMIT_MAX) || 30,
};

if (config.apiKeys.size === 0 && config.nodeEnv === 'production') {
  throw new Error('No API_KEYS configured. Refusing to start in production without at least one key.');
}
