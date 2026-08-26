import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import { config } from './config.js';
import { logger } from './logger.js';
import { apiKeyAuth } from './middleware/apiKeyAuth.js';
import { captchaRateLimiter } from './middleware/rateLimiter.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { healthRouter } from './routes/health.js';
import { createCaptchaRouter } from './routes/captcha.js';
import { MemoryCaptchaStore } from './store/sessionStore.js';

export function createApp({ store = new MemoryCaptchaStore() } = {}) {
  const app = express();

  app.disable('x-powered-by');
  // In production this sits behind a reverse proxy (nginx/Caddy) on the same
  // host. Trusting exactly one hop lets express-rate-limit and req.ip read
  // the real client IP from X-Forwarded-For instead of the proxy's own IP.
  if (config.nodeEnv === 'production') {
    app.set('trust proxy', 1);
  }
  app.use(helmet());
  app.use(
    cors({
      origin: config.corsAllowedOrigins.length > 0 ? config.corsAllowedOrigins : false,
    }),
  );
  app.use(express.json({ limit: '10kb' }));
  app.use(pinoHttp({ logger, autoLogging: config.nodeEnv !== 'test' }));

  // Health checks must be reachable without an API key or CORS restrictions.
  app.use(healthRouter);

  // Rate limit before auth so API-key guessing attempts are throttled too.
  app.use('/api/v1/captcha', captchaRateLimiter, apiKeyAuth, createCaptchaRouter(store));

  // Demo page — same-origin only, never mounted in production.
  if (config.nodeEnv !== 'production') {
    const demoDir = fileURLToPath(new URL('../demo', import.meta.url));
    app.use('/demo', express.static(demoDir));
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  app.locals.store = store;
  return app;
}
