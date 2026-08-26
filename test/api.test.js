import { describe, expect, test } from '@jest/globals';
import request from 'supertest';
import { createApp } from '../src/app.js';

const API_KEY = 'test-key-123';

describe('GET /health', () => {
  test('is reachable without an API key', async () => {
    const app = createApp();
    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});

describe('POST /api/v1/captcha', () => {
  test('rejects requests without an API key', async () => {
    const app = createApp();
    const res = await request(app).post('/api/v1/captcha').send({});

    expect(res.status).toBe(401);
  });

  test('rejects requests with an unknown API key', async () => {
    const app = createApp();
    const res = await request(app).post('/api/v1/captcha').set('x-api-key', 'not-a-real-key').send({});

    expect(res.status).toBe(401);
  });

  test('creates a challenge for a known API key', async () => {
    const app = createApp();
    const res = await request(app).post('/api/v1/captcha').set('x-api-key', API_KEY).send({ type: 'numeric', size: 5 });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ type: 'numeric', expiresIn: expect.any(Number) });
    expect(res.body.svg).toMatch(/^<svg/);
    expect(res.body.id).toMatch(/^[0-9a-f-]{36}$/);
  });

  test('rejects an invalid type', async () => {
    const app = createApp();
    const res = await request(app).post('/api/v1/captcha').set('x-api-key', API_KEY).send({ type: 'nope' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('validation_error');
  });
});

describe('POST /api/v1/captcha/:id/verify', () => {
  async function generate(app) {
    const res = await request(app).post('/api/v1/captcha').set('x-api-key', API_KEY).send({ type: 'alphanumeric' });
    return res.body; // includes debugText outside production
  }

  test('accepts the correct answer once, then rejects reuse', async () => {
    const app = createApp();
    const { id, debugText } = await generate(app);

    const first = await request(app)
      .post(`/api/v1/captcha/${id}/verify`)
      .set('x-api-key', API_KEY)
      .send({ answer: debugText });
    expect(first.body.valid).toBe(true);

    const second = await request(app)
      .post(`/api/v1/captcha/${id}/verify`)
      .set('x-api-key', API_KEY)
      .send({ answer: debugText });
    expect(second.body.valid).toBe(false);
  });

  test('rejects a wrong answer', async () => {
    const app = createApp();
    const { id } = await generate(app);

    const res = await request(app)
      .post(`/api/v1/captcha/${id}/verify`)
      .set('x-api-key', API_KEY)
      .send({ answer: 'definitely-wrong' });

    expect(res.body.valid).toBe(false);
  });

  test('rejects an unknown id format', async () => {
    const app = createApp();
    const res = await request(app)
      .post('/api/v1/captcha/not-a-uuid/verify')
      .set('x-api-key', API_KEY)
      .send({ answer: 'x' });

    expect(res.status).toBe(400);
  });
});
