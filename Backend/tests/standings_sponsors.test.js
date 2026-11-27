process.env.NODE_ENV = 'test';
process.env.ADMIN_EMAIL = 'osc@iiita.ac.in';
process.env.ADMIN_PASSWORD = require('crypto').randomBytes(18).toString('base64url');
const { test, describe, before } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const app = require('../src/app');
const { runSeeds } = require('../src/database/seed');
const db = require('../src/database/db');
const authService = require('../src/features/auth/services/auth.service');
const leaderboardService = require('../src/features/leaderboard/services/leaderboard.service');
const contentService = require('../src/features/content/services/content.service');
const { normalizeImageUrl } = require('../src/features/content/services/content.service');

describe('Participant standings and sponsor images', () => {
  let token = '';
  let admin = null;

  before(async () => {
    await runSeeds();
    // Make sure there are at least 3 participants to rank.
    const users = db.memoryStorage.users;
    for (let i = users.length; i < 3; i += 1) {
      users.push({ id: 900 + i, email: `p${i}@test.local`, full_name: `Participant ${i}`, role_id: 3, points: i * 10, tier: 'Bronze', is_active: true });
    }
    const login = await authService.login({ email: 'osc@iiita.ac.in', password: process.env.ADMIN_PASSWORD }, '127.0.0.1');
    token = login.token;
    admin = login.user;
  });

  const board = async () => {
    const res = await request(app).get('/api/v1/leaderboard');
    assert.strictEqual(res.status, 200);
    return res.body.data;
  };
  const authed = (r) => r.set('Authorization', `Bearer ${token}`);
  const patchParticipant = (id, body) => authed(request(app).patch(`/api/v1/leaderboard/participants/${id}`)).send(body);
  const patchTeamStanding = (id, body) => authed(request(app).patch(`/api/v1/leaderboard/teams/${id}/standing`)).send(body);
  const setTeamPoints = (id, points) => authed(request(app).put(`/api/v1/leaderboard/entries/${id}`)).send({ points });

  let alpha = null;
  const alphaIds = {};

  test('every teammate, including ones added later, appears once with individual points', async () => {
    alpha = (await board()).teams[1];
    const add = (full_name) => authed(request(app).post(`/api/v1/teams/${alpha.id}/participants`)).send({ full_name });
    for (const n of ['Participant A', 'Participant B', 'Participant C']) {
      const r = await add(n);
      assert.strictEqual(r.status, 201, JSON.stringify(r.body));
      alphaIds[n] = r.body.data.id;
    }
    assert.strictEqual((await add('  participant   a ')).status, 409, 'same person cannot be added twice');
    const late = await add('Participant D');
    assert.strictEqual(late.status, 201);
    alphaIds['Participant D'] = late.body.data.id;

    const data = await board();
    assert.strictEqual(data.users, undefined, 'admin login accounts are not published');
    const mine = data.participants.filter((p) => p.team_id === alpha.id);
    assert.deepStrictEqual(mine.map((p) => p.full_name).sort(), ['Participant A', 'Participant B', 'Participant C', 'Participant D']);
    for (const p of mine) {
      assert.strictEqual(p.points, 0, 'new members start at 0 individual points, not the team score');
      assert.strictEqual(p.team_name, alpha.name);
      assert.strictEqual(p.email, undefined);
      assert.strictEqual(p.phone, undefined);
    }
    assert.strictEqual(new Set(data.participants.map((p) => p.id)).size, data.participants.length, 'no duplicates');
    assert.strictEqual(data.teams[0].captain_contact, undefined, 'no captain contact details are published');
  });

  test('individual and team points are independent; each ranking uses its own points', async () => {
    const want = { 'Participant A': 40, 'Participant B': 25, 'Participant C': 15, 'Participant D': 10 };
    for (const [n, pts] of Object.entries(want)) {
      const r = await patchParticipant(alphaIds[n], { points: pts });
      assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    }
    const teamBefore = (await board()).teams.find((t) => t.id === alpha.id);
    assert.strictEqual(teamBefore.points, alpha.points, 'participant edits do not change team points');

    // Team points 120 -> team becomes #1; individual points unchanged.
    const put = await setTeamPoints(alpha.id, 120);
    assert.strictEqual(put.status, 200, JSON.stringify(put.body));
    const data = await board();
    const team = data.teams.find((t) => t.id === alpha.id);
    assert.strictEqual(team.points, 120);
    assert.strictEqual(team.rank, 1);
    const mine = data.participants.filter((p) => p.team_id === alpha.id);
    for (const p of mine) assert.strictEqual(p.points, want[p.full_name], 'team edit does not change participant points');

    // Individual ranking follows individual points: A(40) > B(25) > C(15) > D(10), contiguous ranks.
    const order = data.participants.map((p) => p.full_name);
    assert.ok(order.indexOf('Participant A') < order.indexOf('Participant B'));
    assert.ok(order.indexOf('Participant B') < order.indexOf('Participant C'));
    assert.ok(order.indexOf('Participant C') < order.indexOf('Participant D'));
    assert.deepStrictEqual(data.participants.map((p) => p.rank), data.participants.map((_, i) => i + 1));
    assert.strictEqual(data.participants[0].full_name, 'Participant A');
    assert.ok(mine.every((p) => p.team_rank === 1));
  });

  test('pinning individual and team ranks is separate; validation and auth', async () => {
    const before = await board();
    assert.strictEqual((await patchParticipant(alphaIds['Participant D'], { standing: 1 })).status, 200);
    let data = await board();
    assert.strictEqual(data.participants[0].full_name, 'Participant D');
    assert.deepStrictEqual(data.teams.map((t) => t.id), before.teams.map((t) => t.id), 'team ranking unaffected');

    const lastTeam = data.teams[data.teams.length - 1];
    assert.strictEqual((await patchTeamStanding(lastTeam.id, { standing: 1 })).status, 200);
    const afterTeamPin = await board();
    assert.strictEqual(afterTeamPin.teams[0].id, lastTeam.id);
    assert.deepStrictEqual(afterTeamPin.participants.map((p) => p.id), data.participants.map((p) => p.id), 'individual ranking unaffected');

    const pid = alphaIds['Participant B'];
    for (const bad of ['abc', 2.5, 0, -3, 9999]) assert.strictEqual((await patchParticipant(pid, { standing: bad })).status, 400, `standing ${bad}`);
    for (const bad of ['x', -1, 1.5, '']) assert.strictEqual((await patchParticipant(pid, { points: bad })).status, 400, `points ${bad}`);
    assert.strictEqual((await patchParticipant(pid, {})).status, 400, 'empty update');
    assert.strictEqual((await patchParticipant(pid, { standing: 1 })).status, 409, 'individual #1 is taken');
    assert.strictEqual((await patchParticipant(999999, { points: 1 })).status, 404);
    assert.strictEqual((await patchTeamStanding(data.teams[1].id, { standing: 1 })).status, 409, 'team #1 is taken');
    assert.ok([401, 403].includes((await request(app).patch(`/api/v1/leaderboard/participants/${pid}`).send({ points: 5 })).status));

    const adminView = await authed(request(app).get('/api/v1/leaderboard/participants'));
    assert.strictEqual(adminView.status, 200);
    assert.strictEqual(adminView.body.data.teams[0].id, lastTeam.id);
    assert.strictEqual(adminView.body.data.participants[0].full_name, 'Participant D');

    assert.strictEqual((await patchParticipant(alphaIds['Participant D'], { standing: null })).status, 200);
    assert.strictEqual((await patchTeamStanding(lastTeam.id, { standing: null })).status, 200);
    data = await board();
    assert.strictEqual(data.participants[0].full_name, 'Participant A', 'cleared pin returns to points order');
  });

  test('a team captain is kept on the roster, but not the placeholder name', async () => {
    const sport = (await board()).teams[0].sport_id;
    const create = (body) => authed(request(app).post('/api/v1/teams')).send({ short_code: 'TST', sport_id: sport, college_name: 'Test College', ...body });
    const withCaptain = await create({ name: 'Captain Test XI', captain_name: 'Real Captain' });
    assert.strictEqual(withCaptain.status, 201, JSON.stringify(withCaptain.body));
    const roster = (await request(app).get(`/api/v1/teams/${withCaptain.body.data.id}/participants`)).body.data;
    assert.deepStrictEqual(roster.map((p) => [p.full_name, p.role]), [['Real Captain', 'captain']]);
    const noCaptain = await create({ name: 'No Captain XI' });
    assert.strictEqual(noCaptain.status, 201);
    assert.strictEqual((await request(app).get(`/api/v1/teams/${noCaptain.body.data.id}/participants`)).body.data.length, 0);
  });

  test('standing validation: non-integer, zero, out of range, duplicate', async () => {
    const users = await leaderboardService.getUsersLeaderboard();
    await leaderboardService.updateUserStanding(users[users.length - 1].id, { standing: 1 }, admin.id, '127.0.0.1');
    const other = users.find((u, i) => i < users.length - 1 && !u.standing_override);
    const send = (body) => request(app).patch(`/api/v1/leaderboard/users/${other.id}/standing`).set('Authorization', `Bearer ${token}`).send(body);
    assert.strictEqual((await send({ standing: 'abc' })).status, 400);
    assert.strictEqual((await send({ standing: 2.5 })).status, 400);
    assert.strictEqual((await send({ standing: 0 })).status, 400);
    assert.strictEqual((await send({ standing: -3 })).status, 400);
    assert.strictEqual((await send({ standing: users.length + 1 })).status, 400);
    assert.strictEqual((await send({ standing: 1 })).status, 409, 'rank 1 is already pinned');
  });

  test('clearing a standing returns the participant to points order', async () => {
    const pinned = (await leaderboardService.getUsersLeaderboard()).find((u) => u.standing_override);
    const cleared = await leaderboardService.updateUserStanding(pinned.id, { standing: null }, admin.id, '127.0.0.1');
    assert.strictEqual(cleared.standing_override, null);
    const list = await leaderboardService.getUsersLeaderboard();
    for (let i = 1; i < list.length; i += 1) assert.ok(list[i - 1].points >= list[i].points);
  });

  test('standing endpoint requires admin auth', async () => {
    const res = await request(app).patch('/api/v1/leaderboard/users/1/standing').send({ standing: 1 });
    assert.ok([401, 403].includes(res.status));
  });

  test('increment with `delta` (admin panel payload) uses the full step', async () => {
    const u = (await leaderboardService.getUsersLeaderboard())[0];
    const updated = await leaderboardService.adjustUserPoints(u.id, { action: 'increment', delta: 25 }, admin.id, '127.0.0.1');
    assert.strictEqual(updated.points, u.points + 25);
  });

  test('sponsor image URL normalization', () => {
    assert.strictEqual(normalizeImageUrl('  https://cdn.example.com/a.png  '), 'https://cdn.example.com/a.png');
    assert.strictEqual(normalizeImageUrl('/images/cover.jpg'), '/images/cover.jpg');
    assert.strictEqual(
      normalizeImageUrl('https://drive.google.com/file/d/AbC123_x/view?usp=sharing'),
      'https://drive.google.com/thumbnail?id=AbC123_x&sz=w1600'
    );
    assert.strictEqual(normalizeImageUrl('https://www.dropbox.com/s/xyz/logo.png?dl=0'), 'https://www.dropbox.com/s/xyz/logo.png?raw=1');
    assert.throws(() => normalizeImageUrl('javascript:alert(1)'));
    assert.throws(() => normalizeImageUrl('not a url'));
  });

  test('sponsor cover URL saved by admin is returned by the public API', async () => {
    const sponsor = (await contentService.getSponsors())[0];
    const url = 'https://images.unsplash.com/photo-1500000000000-test?w=800';
    const put = await request(app).put(`/api/v1/content/sponsors/${sponsor.id}`).set('Authorization', `Bearer ${token}`).send({ logo_url: url });
    assert.strictEqual(put.status, 200);
    const list = (await request(app).get('/api/v1/content/sponsors')).body.data;
    assert.strictEqual(list.find((s) => s.id === sponsor.id).logo_url, url);
  });
});
