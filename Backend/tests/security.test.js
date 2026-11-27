process.env.NODE_ENV = 'test';
process.env.FRONTEND_URL = 'https://asmita-26.onrender.com';
process.env.ALLOWED_ORIGINS = 'https://preview.example.test';
const { test, describe } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const app = require('../src/app');

const preflight = (origin, method) =>
  request(app).options('/api/v1/leaderboard/users/1/tier')
    .set('Origin', origin).set('Access-Control-Request-Method', method);

describe('CORS allowlist', () => {
  test('allows the configured production origin and PATCH', async () => {
    const res = await preflight('https://asmita-26.onrender.com', 'PATCH');
    assert.strictEqual(res.headers['access-control-allow-origin'], 'https://asmita-26.onrender.com');
    assert.match(res.headers['access-control-allow-methods'], /PATCH/);
  });
  test('allows extra origins from ALLOWED_ORIGINS', async () => {
    const res = await preflight('https://preview.example.test', 'GET');
    assert.strictEqual(res.headers['access-control-allow-origin'], 'https://preview.example.test');
  });
  test('rejects unknown origins, including look-alike hosts', async () => {
    for (const o of ['https://evil.example', 'https://asmita-26.onrender.com.evil.example', 'https://x.vercel.app']) {
      const res = await preflight(o, 'GET');
      assert.strictEqual(res.headers['access-control-allow-origin'], undefined, o);
    }
  });
});

describe('Route surface and authorization', () => {
  test('file upload endpoint no longer exists', async () => {
    const res = await request(app).post('/api/v1/media/upload').send({});
    assert.strictEqual(res.status, 404);
  });
  test('API is not mounted at the root path', async () => {
    const res = await request(app).get('/sports');
    assert.strictEqual(res.status, 404);
  });
  test('admin mutations require authentication', async () => {
    for (const [m, p] of [['post', '/api/v1/sports'], ['patch', '/api/v1/teams/1/status'],
      ['post', '/api/v1/media/register-url'], ['get', '/api/v1/users'], ['get', '/api/v1/admin/stats']]) {
      const res = await request(app)[m](p).send({});
      assert.strictEqual(res.status, 401, `${m} ${p}`);
    }
  });
  test('public reads work without auth', async () => {
    for (const p of ['/api/v1/sports', '/api/v1/matches', '/api/v1/leaderboard', '/api/v1/events']) {
      const res = await request(app).get(p);
      assert.strictEqual(res.status, 200, p);
    }
  });
  test('anonymous callers cannot list unpublished announcements via includeUnpublished', async () => {
    const announcementsService = require('../src/features/announcements/services/announcements.service');
    await announcementsService.createAnnouncement({ title: 'SECRET-DRAFT', content: 'x', is_published: false }, null, '127.0.0.1');
    const res = await request(app).get('/api/v1/announcements?includeUnpublished=true');
    assert.strictEqual(res.status, 200);
    assert.ok(!JSON.stringify(res.body).includes('SECRET-DRAFT'));
  });
});
