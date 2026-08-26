import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { config } from '../config.js';
import { generateCaptcha, ValidationError } from '../captchaGenerator.js';
import { logger } from '../logger.js';

export function createCaptchaRouter(store) {
  const router = Router();

  // POST /api/v1/captcha — create a new challenge
  router.post('/', (req, res) => {
    const { type = 'alphanumeric', size = 6 } = req.body ?? {};

    const { text, svg } = generateCaptcha(type, size);
    const id = randomUUID();

    store.create(id, text, config.captchaTtlSeconds);

    logger.info({ project: req.project, type, size }, 'captcha_generated');

    const body = { id, type, svg, expiresIn: config.captchaTtlSeconds };
    // Convenience only, never in production: lets callers/tests verify the
    // round trip without OCR. The plaintext answer is never exposed otherwise.
    if (config.nodeEnv !== 'production') body.debugText = text;

    res.status(201).json(body);
  });

  // POST /api/v1/captcha/:id/verify — single-use answer check
  router.post('/:id/verify', (req, res) => {
    const { id } = req.params;
    const { answer } = req.body ?? {};

    if (!/^[0-9a-f-]{36}$/i.test(id)) {
      throw new ValidationError('Invalid captcha id');
    }
    if (typeof answer !== 'string' || answer.length === 0 || answer.length > 32) {
      throw new ValidationError('answer must be a non-empty string');
    }

    const valid = store.verify(id, answer);

    logger.info({ project: req.project, valid }, 'captcha_verified');

    res.json({ valid });
  });

  return router;
}
