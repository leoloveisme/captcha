import rateLimit from 'express-rate-limit';
import { config } from '../config.js';

export const captchaRateLimiter = rateLimit({
  windowMs: config.rateLimitWindowMs,
  max: config.rateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: 'rate_limited', message: 'Too many requests, slow down.' } },
});
