import { config } from '../config.js';
import { logger } from '../logger.js';

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || 500;

  logger.error({ err, statusCode, path: req.path }, 'request_failed');

  res.status(statusCode).json({
    error: {
      code: err.name === 'ValidationError' ? 'validation_error' : 'internal_error',
      message: statusCode === 500 && config.nodeEnv === 'production' ? 'Internal server error' : err.message,
    },
  });
}

export function notFoundHandler(req, res) {
  res.status(404).json({ error: { code: 'not_found', message: 'Route not found' } });
}
