import { config } from '../config.js';

/**
 * Requires a valid `X-API-Key` header. Each key maps to a project name
 * (least-privilege: a key only proves "this is a known caller", nothing more).
 */
export function apiKeyAuth(req, res, next) {
  const key = req.get('x-api-key');

  if (!key || !config.apiKeys.has(key)) {
    return res.status(401).json({
      error: { code: 'unauthorized', message: 'Missing or invalid API key' },
    });
  }

  req.project = config.apiKeys.get(key);
  next();
}
