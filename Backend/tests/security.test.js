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

describe('Master admin (env) and DB admin management', () => {
  const masterEmail = 'master@asmita.test';
  const masterPassword = 'MasterEnvPassword123!';
  const dbAdminEmail = 'co-admin@asmita.test';
  const dbAdminPassword = 'DbAdminPassword123!';

  test('master admin logs in from env even when users table is empty and creates/manages DB admins', async () => {
    const prevEmail = process.env.ADMIN_EMAIL;
    const prevPassword = process.env.ADMIN_PASSWORD;
    process.env.ADMIN_EMAIL = masterEmail;
    process.env.ADMIN_PASSWORD = masterPassword;

    try {
      const badLogin = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: masterEmail, password: 'wrong-password' });
      assert.strictEqual(badLogin.status, 401);

      const masterLogin = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: masterEmail, password: masterPassword });
      assert.strictEqual(masterLogin.status, 200);
      assert.strictEqual(masterLogin.body.data.user.email, masterEmail);
      assert.strictEqual(masterLogin.body.data.user.isMaster, true);
      const masterToken = masterLogin.body.data.token;

      const meRes = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${masterToken}`);
      assert.strictEqual(meRes.status, 200);
      assert.strictEqual(meRes.body.data.email, masterEmail);
      assert.strictEqual(meRes.body.data.isMaster, true);

      // Cannot create a DB admin using the env master email
      const reservedRes = await request(app)
        .post('/api/v1/users')
        .set('Authorization', `Bearer ${masterToken}`)
        .send({ fullName: 'Duplicate', email: masterEmail, password: dbAdminPassword });
      assert.strictEqual(reservedRes.status, 409);

      // Create a DB admin
      const createRes = await request(app)
        .post('/api/v1/users')
        .set('Authorization', `Bearer ${masterToken}`)
        .send({ fullName: 'Co Admin', email: dbAdminEmail, password: dbAdminPassword });
      assert.strictEqual(createRes.status, 201);
      assert.strictEqual(createRes.body.data.email, dbAdminEmail);
      const createdId = createRes.body.data.id;

      // New DB admin can log in and hit /auth/me
      const dbLogin = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: dbAdminEmail, password: dbAdminPassword });
      assert.strictEqual(dbLogin.status, 200);
      assert.strictEqual(dbLogin.body.data.user.email, dbAdminEmail);
      assert.strictEqual(dbLogin.body.data.user.isMaster, false);

      const dbMe = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${dbLogin.body.data.token}`);
      assert.strictEqual(dbMe.status, 200);
      assert.strictEqual(dbMe.body.data.email, dbAdminEmail);

      // Master admin can delete the DB admin
      const delRes = await request(app)
        .delete(`/api/v1/users/${createdId}`)
        .set('Authorization', `Bearer ${masterToken}`);
      assert.strictEqual(delRes.status, 200);

      // Deleted DB admin can no longer log in
      const deletedLogin = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: dbAdminEmail, password: dbAdminPassword });
      assert.strictEqual(deletedLogin.status, 401);
    } finally {
      if (prevEmail === undefined) delete process.env.ADMIN_EMAIL;
      else process.env.ADMIN_EMAIL = prevEmail;
      if (prevPassword === undefined) delete process.env.ADMIN_PASSWORD;
      else process.env.ADMIN_PASSWORD = prevPassword;
    }
  });
});
