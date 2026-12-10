const { test, describe } = require('node:test');
const assert = require('node:assert');
const {
  normalizeEntries,
  resolveEntries,
  mergeEntryUpdates,
  summarizeEntries,
  computeAwards,
  applyAwardsDelta
} = require('../src/features/matches/utils/multiEntry');

describe('Multi-entry race/heat helpers', () => {
  test('normalizeEntries assigns lanes and validates fields', () => {
    const out = normalizeEntries([
      { name: 'Sohaib', college: 'UCER' },
      { name: 'Vikash', college: 'IERT', rank: 2, medal: 'Silver', points: 7, score: '10.91s' }
    ]);
    assert.strictEqual(out.length, 2);
    assert.deepStrictEqual(out[0], {
      lane: 1,
      participant_id: null,
      team_id: null,
      name: 'Sohaib',
      college: 'UCER',
      score: '',
      rank: null,
      medal: null,
      points: 0
    });
    assert.strictEqual(out[1].medal, 'silver');
    assert.strictEqual(out[1].points, 7);
    assert.throws(() => normalizeEntries([{ name: 'X', medal: 'platinum' }]), (e) => e.statusCode === 400);
    assert.throws(() => normalizeEntries([{}]), (e) => e.statusCode === 400);
  });

  test('resolveEntries fills name, college, and team_id from participants and teams', async () => {
    const memoryStorage = {
      teams: [
        { id: 10, name: 'UCER', college_name: 'UCER' },
        { id: 11, name: 'IERT', college_name: 'IERT' }
      ],
      participants: [
        { id: 101, team_id: 10, full_name: 'Sohaib' },
        { id: 102, team_id: 11, full_name: 'Vikash' }
      ]
    };
    const resolved = await resolveEntries(null, [{ participant_id: 101 }, { participant_id: 102 }], memoryStorage);
    assert.strictEqual(resolved[0].name, 'Sohaib');
    assert.strictEqual(resolved[0].college, 'UCER');
    assert.strictEqual(resolved[0].team_id, 10);
    assert.strictEqual(resolved[1].name, 'Vikash');
    assert.strictEqual(resolved[1].team_id, 11);

    const fakeDb = {
      async query(sql) {
        if (sql.includes('FROM participants')) {
          return {
            rows: [
              { id: 101, team_id: 10, full_name: 'Sohaib', team_name: 'UCER', college_name: 'UCER' }
            ]
          };
        }
        return { rows: [] };
      }
    };
    const resolvedPg = await resolveEntries(fakeDb, [{ participant_id: 101 }]);
    assert.strictEqual(resolvedPg[0].team_id, 10);
    assert.strictEqual(resolvedPg[0].name, 'Sohaib');
    assert.strictEqual(resolvedPg[0].college, 'UCER');
  });

  test('mergeEntryUpdates patches existing entries by participant_id or name', () => {
    const base = [
      { lane: 1, participant_id: 101, team_id: 10, name: 'Sohaib', college: 'UCER', score: '', rank: null, medal: null, points: 0 },
      { lane: 2, participant_id: 102, team_id: 11, name: 'Vikash', college: 'IERT', score: '', rank: null, medal: null, points: 0 },
      { lane: 3, participant_id: 103, team_id: 11, name: 'Hardik', college: 'IERT', score: '', rank: null, medal: null, points: 0 }
    ];
    const merged = mergeEntryUpdates(base, [
      { participant_id: 102, rank: 1, score: '10.80s', points: 10 },
      { name: 'Hardik', rank: 2, score: '10.95s', points: 7 }
    ]);
    assert.strictEqual(merged.length, 3);
    assert.strictEqual(merged[1].rank, 1);
    assert.strictEqual(merged[1].college, 'IERT');
    assert.strictEqual(merged[2].rank, 2);
    assert.strictEqual(merged[2].participant_id, 103);

    const summary = summarizeEntries(merged);
    assert.strictEqual(summary.scoreA, '1. Vikash (IERT) (10.80s)');
    assert.strictEqual(summary.scoreB, '2. Hardik (IERT) (10.95s)');
  });

  test('computeAwards and applyAwardsDelta accumulate and revert same-college medals cleanly', async () => {
    const entries = [
      { lane: 1, participant_id: 101, team_id: 10, name: 'Sohaib', college: 'UCER', rank: 1, points: 10 },
      { lane: 2, participant_id: 102, team_id: 11, name: 'Vikash', college: 'IERT', rank: 2, points: 7 },
      { lane: 3, participant_id: 103, team_id: 11, name: 'Hardik', college: 'IERT', rank: 3, points: 5 }
    ];
    const awards = computeAwards(entries);
    assert.deepStrictEqual(awards, {
      teams: {
        '10': { gold: 1, silver: 0, bronze: 0 },
        '11': { gold: 0, silver: 1, bronze: 1 }
      },
      participants: { '101': 10, '102': 7, '103': 5 }
    });

    const teamState = {
      10: { gold: 0, silver: 0, bronze: 0 },
      11: { gold: 0, silver: 0, bronze: 0 }
    };
    const partState = { 101: 0, 102: 0, 103: 0 };
    const recomputed = [];
    const fakeClient = {
      async query(sql, params) {
        if (sql.includes('UPDATE teams')) {
          const [g, s, b, id] = params;
          teamState[id].gold = Math.max(0, teamState[id].gold + g);
          teamState[id].silver = Math.max(0, teamState[id].silver + s);
          teamState[id].bronze = Math.max(0, teamState[id].bronze + b);
        } else if (sql.includes('UPDATE participants')) {
          const [pts, id] = params;
          partState[id] = Math.max(0, partState[id] + pts);
        }
      }
    };
    const fakeStandings = {
      async recomputeTeams(_c, ids) { recomputed.push(...ids); }
    };

    await applyAwardsDelta(fakeClient, awards, 1, fakeStandings);
    assert.deepStrictEqual(teamState[11], { gold: 0, silver: 1, bronze: 1 });
    assert.strictEqual(partState[101], 10);
    assert.deepStrictEqual(recomputed, [10, 11]);

    await applyAwardsDelta(fakeClient, awards, -1, fakeStandings);
    assert.deepStrictEqual(teamState[11], { gold: 0, silver: 0, bronze: 0 });
    assert.strictEqual(partState[101], 0);
  });
});
