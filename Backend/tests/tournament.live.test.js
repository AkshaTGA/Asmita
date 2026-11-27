// Live integration test for the tournament engine. Needs PostgreSQL, so it only runs when
// TEST_DATABASE_URL is set (a disposable Neon dev branch). It refuses to run against the
// database configured in Backend/.env, and it removes every row it creates.
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const TEST_URL = process.env.TEST_DATABASE_URL;
const skip = !TEST_URL;

if (!skip) {
  const hostOf = (u) => new URL(u).host;
  const envFile = path.join(__dirname, '../.env');
  if (fs.existsSync(envFile)) {
    const configured = require('dotenv').parse(fs.readFileSync(envFile)).DATABASE_URL;
    if (configured && hostOf(configured) === hostOf(TEST_URL)) {
      throw new Error('Refusing to run: TEST_DATABASE_URL points at the database configured in Backend/.env');
    }
  }
  process.env.DEV_DATABASE_URL = TEST_URL;
  delete process.env.USE_MOCK_STORAGE;
  process.env.NODE_ENV = 'development';
  process.env.JWT_SECRET = 'tournament-test-secret';
  process.env.COOKIE_SECRET = 'tournament-test-cookie';
}

describe('Tournament engine (live database)', { skip }, () => {
  let request, app, db, jwt, A;
  const created = { sports: [], events: [], slots: [] };
  const api = (m, p, body) => {
    let r = request(app)[m](`/api/v1${p}`).set(A);
    if (body !== undefined) r = r.send(body);
    return r;
  };
  const pub = (p) => request(app).get(`/api/v1${p}`);
  const data = async (r, status = [200, 201]) => {
    const res = await r;
    assert.ok([].concat(status).includes(res.status), `status ${res.status}: ${JSON.stringify(res.body).slice(0, 200)}`);
    return res.body.data;
  };

  before(async () => {
    request = require('supertest');
    jwt = require('jsonwebtoken');
    app = require('../src/app');
    db = require('../src/database/db');
    const hc = await db.testConnection();
    assert.strictEqual(hc.mode, 'PostgreSQL');
    const admin = (await db.query("SELECT u.id FROM users u JOIN roles r ON r.id = u.role_id WHERE r.name = 'admin' AND u.is_active ORDER BY u.id LIMIT 1")).rows[0];
    A = { Authorization: `Bearer ${jwt.sign({ id: admin.id }, process.env.JWT_SECRET, { expiresIn: '15m' })}` };
  });

  after(async () => {
    if (!db) return;
    for (const id of created.sports) await db.query('DELETE FROM sports WHERE id = $1', [id]); // cascades teams/stages/matches
    for (const id of created.slots) await db.query('DELETE FROM schedule_slots WHERE id = $1', [id]);
    for (const id of created.events) await db.query('DELETE FROM events WHERE id = $1', [id]);
    await db.query("DELETE FROM college_rank_overrides WHERE college_name LIKE 'ZZ %'");
    await db.query('DELETE FROM teams WHERE name LIKE $1', ['ZZ %']);
  });

  test('knockout: configurable stages, TBD slots, automatic advancement, editable results', async () => {
    const sport = await data(api('post', '/sports', { name: 'ZZ Test Sport', element: 'fire', is_published: false }));
    created.sports.push(sport.id);
    const t = [];
    for (const n of ['Alpha', 'Bravo', 'Charlie', 'Delta']) {
      t.push(await data(api('post', '/teams', { name: `ZZ ${n}`, short_code: n.slice(0, 3).toUpperCase(), sport_id: sport.id, college_name: `ZZ College ${n}` })));
    }

    // any number of stages, any names
    const sf = await data(api('post', '/tournament/stages', { sport_id: sport.id, name: 'Semi-final' }));
    const fin = await data(api('post', '/tournament/stages', { sport_id: sport.id, name: 'Final' }));
    const bronze = await data(api('post', '/tournament/stages', { sport_id: sport.id, name: 'Bronze Final' }));
    const dup = await api('post', '/tournament/stages', { sport_id: sport.id, name: 'Final' });
    assert.strictEqual(dup.status, 409);

    const start = '2030-01-01T10:00:00.000Z';
    const sfIds = (await data(api('post', `/tournament/stages/${sf.id}/generate`, { count: 2, base_start: start }))).created;
    const finId = (await data(api('post', `/tournament/stages/${fin.id}/generate`, { count: 1, base_start: '2030-01-02T10:00:00.000Z', feed: { from_stage_id: sf.id, outcome: 'winner' } }))).created[0];
    const bronzeId = (await data(api('post', `/tournament/stages/${bronze.id}/generate`, { count: 1, base_start: '2030-01-02T08:00:00.000Z', feed: { from_stage_id: sf.id, outcome: 'loser' } }))).created[0];

    await data(api('put', `/tournament/matches/${sfIds[0]}/slots`, { team_a_id: t[0].id, team_b_id: t[1].id }));
    await data(api('put', `/tournament/matches/${sfIds[1]}/slots`, { team_a_id: t[2].id, team_b_id: t[3].id }));

    // public API: TBD placeholders and bracket-compatible round names
    const pubSf = (await data(pub(`/matches?sportId=${sport.id}`))).length;
    assert.strictEqual(pubSf, 4);
    const matches = await data(pub(`/matches?sportId=${sport.id}`));
    const byId = Object.fromEntries(matches.map((m) => [m.id, m]));
    assert.strictEqual(byId[finId].team_a_name, 'TBD');
    assert.strictEqual(byId[finId].round_name, 'Final');
    assert.strictEqual(byId[bronzeId].round_name, 'Bronze Final');
    assert.deepStrictEqual([byId[sfIds[0]].round_name, byId[sfIds[1]].round_name], ['Semi-final 1', 'Semi-final 2']);
    const fixture = await data(pub(`/matches/${finId}`)); // TBD match is fetchable without error
    assert.strictEqual(fixture.team_b_name, 'TBD');

    // a knockout draw is refused
    const draw = await api('put', `/tournament/matches/${sfIds[0]}/complete`, { score_a: 1, score_b: 1 });
    assert.strictEqual(draw.status, 400);

    // SF1: Alpha beats Bravo -> Alpha to the final, Bravo to the bronze match
    await data(api('put', `/tournament/matches/${sfIds[0]}/complete`, { score_a: 2, score_b: 1 }));
    let f = await data(pub(`/matches/${finId}`));
    let b = await data(pub(`/matches/${bronzeId}`));
    assert.strictEqual(f.team_a_id, t[0].id);
    assert.strictEqual(f.team_b_name, 'TBD');
    assert.strictEqual(b.team_a_id, t[1].id);

    // SF2: Delta wins
    await data(api('put', `/tournament/matches/${sfIds[1]}/complete`, { score_a: 0, score_b: 3 }));
    f = await data(pub(`/matches/${finId}`));
    b = await data(pub(`/matches/${bronzeId}`));
    assert.deepStrictEqual([f.team_a_id, f.team_b_id], [t[0].id, t[3].id]);
    assert.deepStrictEqual([b.team_a_id, b.team_b_id], [t[1].id, t[2].id]);

    // standings derive from results (win = 15 points under the active rules)
    const team = async (i) => data(api('get', `/teams/${t[i].id}`));
    let alpha = await team(0);
    assert.strictEqual(alpha.wins, 1);
    assert.strictEqual(alpha.matches_played, 1);

    // manual adjustment survives later result changes
    await data(api('put', `/tournament/teams/${t[0].id}/totals`, { wins: 5 }));
    alpha = await team(0);
    assert.strictEqual(alpha.wins, 5);
    assert.strictEqual(alpha.adjust_wins, 4);

    // editing SF1 (Bravo actually won) re-routes both the final and the bronze slot
    await data(api('put', `/tournament/matches/${sfIds[0]}/complete`, { score_a: 1, score_b: 2 }));
    f = await data(pub(`/matches/${finId}`));
    b = await data(pub(`/matches/${bronzeId}`));
    assert.strictEqual(f.team_a_id, t[1].id);
    assert.strictEqual(b.team_a_id, t[0].id);
    alpha = await team(0);
    assert.strictEqual(alpha.wins, 4, 'derived wins fell to 0, adjustment of +4 kept');
    assert.strictEqual(alpha.losses, 1);

    // once the final is played, its feeder cannot be changed silently
    await data(api('put', `/tournament/matches/${finId}/complete`, { score_a: 1, score_b: 2, winner_team_id: t[3].id }));
    const blocked = await api('put', `/tournament/matches/${sfIds[0]}/complete`, { score_a: 5, score_b: 0 });
    assert.strictEqual(blocked.status, 409);
    await data(api('put', `/tournament/matches/${finId}/reopen`, {}));
    await data(api('put', `/tournament/matches/${sfIds[0]}/complete`, { score_a: 5, score_b: 0 }));
    f = await data(pub(`/matches/${finId}`));
    assert.strictEqual(f.team_a_id, t[0].id);

    // reopening a semi-final empties the slot it fed
    await data(api('put', `/tournament/matches/${sfIds[0]}/reopen`, {}));
    f = await data(pub(`/matches/${finId}`));
    assert.strictEqual(f.team_a_name, 'TBD');
    alpha = await team(0);
    assert.strictEqual(alpha.wins, 4, 'adjustment (4) + 0 derived');

    // stages are reorderable and renaming a stage renames its matches for the public bracket
    await data(api('put', `/tournament/sports/${sport.id}/stages/order`, { ids: [bronze.id, fin.id, sf.id] }));
    await data(api('put', `/tournament/stages/${sf.id}`, { name: 'Semi Final' }));
    assert.strictEqual((await data(pub(`/matches/${sfIds[0]}`))).round_name, 'Semi Final 1');
    const stages = await data(api('get', `/tournament/stages?sportId=${sport.id}`));
    assert.deepStrictEqual(stages.map((s) => s.name), ['Bronze Final', 'Final', 'Semi Final']);

    // names with digits keep the slot number unambiguous for the public bracket
    const r16 = await data(api('post', '/tournament/stages', { sport_id: sport.id, name: 'Round of 16' }));
    await data(api('post', `/tournament/stages/${r16.id}/generate`, { count: 2, base_start: start }));
    const r16m = (await data(pub(`/matches?sportId=${sport.id}`))).filter((m) => /Round of 16/.test(m.round_name));
    assert.deepStrictEqual(r16m.map((m) => m.round_name).sort(), ['Match 1 – Round of 16', 'Match 2 – Round of 16']);

    // visibility: hidden matches and teams disappear from public endpoints, admins still see them
    await data(api('put', `/matches/${bronzeId}`, { is_published: false }));
    assert.ok(!(await data(pub(`/matches?sportId=${sport.id}`))).some((m) => m.id === bronzeId));
    assert.strictEqual((await pub(`/matches/${bronzeId}`)).status, 404);
    assert.ok((await data(api('get', `/matches?sportId=${sport.id}&includeUnpublished=true`))).some((m) => m.id === bronzeId));
    await data(api('put', `/teams/${t[2].id}`, { is_published: false }));
    assert.ok(!(await data(pub(`/teams?sportId=${sport.id}`))).some((x) => x.id === t[2].id));
    assert.ok((await data(api('get', `/teams?sportId=${sport.id}&includeUnpublished=true`))).some((x) => x.id === t[2].id));
    assert.strictEqual((await pub('/matches?includeUnpublished=true')).body.data.some((m) => m.id === bronzeId), false, 'anonymous cannot request hidden rows');

    // deleting a feeder removes the dead rule but not the match it fed; deleting a stage keeps its matches
    await data(api('delete', `/tournament/matches/${sfIds[1]}`));
    const finAfter = (await data(api('get', `/tournament/overview?sportId=${sport.id}`))).matches.find((m) => m.id === finId);
    assert.strictEqual(finAfter.team_b_source, null);
    await data(api('delete', `/tournament/stages/${fin.id}`));
    assert.ok((await data(pub(`/matches/${finId}`))).id === finId);
  });

  test('round robin with qualification by group rank, standings reset and rank overrides', async () => {
    const sport = await data(api('post', '/sports', { name: 'ZZ League Sport', element: 'water' }));
    created.sports.push(sport.id);
    const t = [];
    for (const n of ['One', 'Two', 'Three']) {
      t.push(await data(api('post', '/teams', { name: `ZZ ${n}`, short_code: n.slice(0, 3).toUpperCase(), sport_id: sport.id, college_name: `ZZ College ${n}` })));
    }
    const group = await data(api('post', '/tournament/stages', { sport_id: sport.id, name: 'Group A', format: 'round_robin' }));
    const final = await data(api('post', '/tournament/stages', { sport_id: sport.id, name: 'Final' }));
    const ids = (await data(api('post', `/tournament/stages/${group.id}/round-robin`, { team_ids: t.map((x) => x.id), base_start: '2030-02-01T10:00:00.000Z' }))).created;
    assert.strictEqual(ids.length, 3);
    const finId = (await data(api('post', `/tournament/stages/${final.id}/generate`, { count: 1, base_start: '2030-02-05T10:00:00.000Z' }))).created[0];
    await data(api('put', `/tournament/matches/${finId}/slots`, { team_a_source: { type: 'rank', stage_id: group.id, rank: 1 }, team_b_source: { type: 'rank', stage_id: group.id, rank: 2 } }));
    let fin = await data(pub(`/matches/${finId}`));
    assert.strictEqual(fin.team_a_name, 'TBD');

    // One beats Two and Three, Two beats Three  => table: One, Two, Three
    const matches = (await data(api('get', `/tournament/overview?sportId=${sport.id}`))).matches.filter((m) => ids.includes(m.id));
    for (const m of matches) {
      const aWins = m.team_a_id < m.team_b_id; // lower id = stronger
      await data(api('put', `/tournament/matches/${m.id}/complete`, aWins ? { score_a: 2, score_b: 0 } : { score_a: 0, score_b: 2 }));
    }
    fin = await data(pub(`/matches/${finId}`));
    assert.deepStrictEqual([fin.team_a_id, fin.team_b_id], [t[0].id, t[1].id]);

    // a source loop is rejected
    const loop = await api('put', `/tournament/matches/${ids[0]}/slots`, { team_a_source: { type: 'winner', match_id: finId } });
    assert.ok([400, 409].includes(loop.status));

    // leaderboard: points from results, then rank override, then reset
    let board = await data(pub('/leaderboard'));
    const mine = board.collegeChampionship.filter((c) => ['ZZ College One', 'ZZ College Two', 'ZZ College Three'].includes(c.college_name));
    assert.deepStrictEqual(mine.map((c) => c.college_name), ['ZZ College One', 'ZZ College Two', 'ZZ College Three']);
    await data(api('put', '/tournament/standings/rank-overrides', { items: [{ college_name: 'ZZ College Three', rank: 1 }] }));
    board = await data(pub('/leaderboard'));
    assert.strictEqual(board.collegeChampionship[0].college_name, 'ZZ College Three');
    assert.strictEqual(board.collegeChampionship[0].rank, 1);
    assert.deepStrictEqual(board.collegeChampionship.map((c) => c.rank), board.collegeChampionship.map((_, i) => i + 1));

    const noConfirm = await api('post', '/tournament/standings/reset', { sport_id: sport.id });
    assert.strictEqual(noConfirm.status, 400);
    await data(api('post', '/tournament/standings/reset', { sport_id: sport.id, confirm: 'RESET' }));
    const one = await data(api('get', `/teams/${t[0].id}`));
    assert.strictEqual(one.wins, 0);
    assert.strictEqual(one.points, 0);
    assert.strictEqual((await data(pub(`/matches/${ids[0]}`))).status, 'COMPLETED', 'reset never touches matches');
    await data(api('put', '/tournament/standings/rank-overrides', { items: [] }));
  });

  test('overlapping fixture edits and result entries never deadlock', async () => {
    const sport = await data(api('post', '/sports', { name: 'ZZ Race Sport', element: 'air' }));
    created.sports.push(sport.id);
    const t = [];
    for (const n of ['W', 'X', 'Y', 'Z']) {
      t.push(await data(api('post', '/teams', { name: `ZZ Race ${n}`, short_code: `ZR${n}`, sport_id: sport.id, college_name: `ZZ Race College ${n}` })));
    }
    const sf = await data(api('post', '/tournament/stages', { sport_id: sport.id, name: 'Semi-final' }));
    const fin = await data(api('post', '/tournament/stages', { sport_id: sport.id, name: 'Final' }));
    const bronze = await data(api('post', '/tournament/stages', { sport_id: sport.id, name: 'Bronze Final' }));
    const [m1, m2] = (await data(api('post', `/tournament/stages/${sf.id}/generate`, { count: 2, base_start: '2031-01-01T10:00:00.000Z' }))).created;
    await data(api('post', `/tournament/stages/${fin.id}/generate`, { count: 1, base_start: '2031-01-02T10:00:00.000Z', feed: { from_stage_id: sf.id, outcome: 'winner' } }));
    await data(api('post', `/tournament/stages/${bronze.id}/generate`, { count: 1, base_start: '2031-01-02T08:00:00.000Z', feed: { from_stage_id: sf.id, outcome: 'loser' } }));
    await data(api('put', `/tournament/matches/${m1}/slots`, { team_a_id: t[0].id, team_b_id: t[1].id }));
    await data(api('put', `/tournament/matches/${m2}/slots`, { team_a_id: t[2].id, team_b_id: t[3].id }));

    // previously: editing match m2 (round-name sync) while m1's result moved teams into Final/Bronze deadlocked
    for (let i = 0; i < 4; i += 1) {
      const out = await Promise.all([
        api('put', `/tournament/matches/${m1}/complete`, { score_a: i + 2, score_b: 1 }),
        api('put', `/matches/${m2}`, { venue_id: null }),
        api('put', `/tournament/matches/${m2}/slots`, { team_a_id: t[2].id, team_b_id: t[3].id }),
        api('put', `/tournament/stages/${sf.id}`, { name: 'Semi-final' })
      ]);
      assert.ok(out.every((r) => r.status < 500), `statuses: ${out.map((r) => r.status).join(',')} ${JSON.stringify(out.map((r) => r.body.message))}`);
      await data(api('put', `/tournament/matches/${m1}/reopen`, {}));
    }
  });

  test('schedule ordering, visibility and fixture links; homepage content', async () => {
    const ev = await data(api('post', '/events', { title: 'ZZ Event', status: 'Upcoming', sort_order: -5 }));
    created.events.push(ev.id);
    const s1 = await data(api('post', '/events/schedules', { event_id: ev.id, title: 'ZZ Slot B', event_date: '1 Jan', start_time: '10:00', venue: 'V', sort_order: 2 }));
    const s2 = await data(api('post', '/events/schedules', { event_id: ev.id, title: 'ZZ Slot A', event_date: '1 Jan', start_time: '09:00', venue: 'V', sort_order: 1, is_published: false }));
    created.slots.push(s1.id, s2.id);
    let events = await data(pub('/events'));
    assert.strictEqual(events[0].id, ev.id, 'sort_order controls event order');
    assert.deepStrictEqual(events[0].schedules.map((s) => s.title), ['ZZ Slot B'], 'unpublished slot hidden publicly');
    events = await data(api('get', '/events?includeUnpublished=true'));
    assert.deepStrictEqual(events.find((e) => e.id === ev.id).schedules.map((s) => s.title), ['ZZ Slot A', 'ZZ Slot B']);
    const anon = await pub('/events/schedules?includeUnpublished=true');
    assert.ok(!anon.body.data.some((s) => s.id === s2.id));

    // homepage content
    const home = await data(pub('/content/home'));
    assert.deepStrictEqual(Object.keys(home).sort(), ['days', 'faqs', 'fest', 'gallery']);
    assert.strictEqual(home.gallery.length, 7);
    assert.strictEqual((await api('put', '/content/home/days', { value: [] })).status, 400);
    assert.strictEqual((await api('put', '/content/home/gallery', { value: home.gallery.slice(0, 3) })).status, 400);
    assert.strictEqual((await api('put', '/content/home/nonsense', { value: {} })).status, 404);
    assert.strictEqual((await request(app).put('/api/v1/content/home/faqs').send({ value: home.faqs })).status, 401);
    const edited = home.faqs.map((x, i) => (i === 0 ? { ...x, a: `${x.a} (edited)` } : x));
    await data(api('put', '/content/home/faqs', { value: edited }));
    assert.match((await data(pub('/content/home'))).faqs[0].a, /\(edited\)$/);
    await data(api('put', '/content/home/faqs', { value: home.faqs })); // restore
    assert.deepStrictEqual((await data(pub('/content/home'))).faqs, home.faqs);
  });
});
