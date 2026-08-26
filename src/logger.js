import pino from 'pino';
import { config } from './config.js';

// Structured JSON logs. Never log answers, API keys, or full captcha ids.
export const logger = pino({
  level: config.nodeEnv === 'production' ? 'info' : 'debug',
});
