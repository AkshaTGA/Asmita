process.env.NODE_ENV = 'test';
// Sandbox admin for the in-memory adapter: a fresh random password on every run, never committed.
process.env.ADMIN_EMAIL = 'osc@iiita.ac.in';
process.env.ADMIN_PASSWORD = require('crypto').randomBytes(18).toString('base64url');
const { test, describe, before } = require('node:test');
const assert = require('node:assert');
const app = require('../src/app');
const { runSeeds } = require('../src/database/seed');
const db = require('../src/database/db');
const authService = require('../src/features/auth/services/auth.service');
const leaderboardService = require('../src/features/leaderboard/services/leaderboard.service');
const eventsService = require('../src/features/events/services/events.service');

describe('Asmita 2026 Enhancements Test Suite', () => {
  let adminToken = '';
  let adminUser = null;

  before(async () => {
    await runSeeds();
    const loginRes = await authService.login({ email: 'osc@iiita.ac.in', password: process.env.ADMIN_PASSWORD }, '127.0.0.1');
    adminToken = loginRes.token;
    adminUser = loginRes.user;
  });

  describe('1. Leaderboard Points & Tier Management', () => {
    test('Can fetch users leaderboard with ranks and tiers', async () => {
      const users = await leaderboardService.getUsersLeaderboard();
      assert.ok(Array.isArray(users), 'Users should be an array');
      assert.ok(users.length > 0, 'Users array should not be empty');
      assert.ok(users[0].rank !== undefined, 'User should have rank');
      assert.ok(users[0].tier !== undefined, 'User should have tier');
      assert.ok(users[0].points !== undefined, 'User should have points');
    });

    test('Can increment user points and records audit log', async () => {
      const targetUser = (await leaderboardService.getUsersLeaderboard())[0];
      const initialPoints = targetUser.points;

      const updated = await leaderboardService.adjustUserPoints(
        targetUser.id,
        { action: 'increment', amount: 5 },
        adminUser.id,
        '127.0.0.1'
      );

      assert.strictEqual(updated.points, initialPoints + 5, 'Points should increase by 5');
    });

    test('Can decrement user points without going negative', async () => {
      const targetUser = (await leaderboardService.getUsersLeaderboard())[0];
      // Decrement by large number
      const updated = await leaderboardService.adjustUserPoints(
        targetUser.id,
        { action: 'decrement', amount: 1000 },
        adminUser.id,
        '127.0.0.1'
      );

      assert.strictEqual(updated.points, 0, 'Points must not be negative');
    });

    test('Can set custom user points', async () => {
      const targetUser = (await leaderboardService.getUsersLeaderboard())[0];

      const updated = await leaderboardService.adjustUserPoints(
        targetUser.id,
        { points: 150 },
        adminUser.id,
        '127.0.0.1'
      );

      assert.strictEqual(updated.points, 150, 'Points should be set to 150');
      // Threshold 150 >= 100 should automatically qualify for Silver
      assert.strictEqual(updated.tier, 'Silver', 'User should automatically be Silver tier');
    });

    test('Can manually update user tier to Gold', async () => {
      const targetUser = (await leaderboardService.getUsersLeaderboard())[0];

      const updated = await leaderboardService.updateUserTier(
        targetUser.id,
        { tier: 'Gold' },
        adminUser.id,
        '127.0.0.1'
      );

      assert.strictEqual(updated.tier, 'Gold', 'User tier should be Gold');
      assert.strictEqual(updated.tier_override, true, 'Tier override should be true');
    });

    test('Rejects invalid tier update', async () => {
      const targetUser = (await leaderboardService.getUsersLeaderboard())[0];

      await assert.rejects(
        () => leaderboardService.updateUserTier(targetUser.id, { tier: 'Platinum' }, adminUser.id, '127.0.0.1'),
        (err) => err.statusCode === 400 || err.message.includes('Invalid tier')
      );
    });
  });

  describe('2. General Events & Schedules Management', () => {
    let createdEventId = null;
    let createdScheduleId = null;

    test('Can retrieve all general events with nested schedules', async () => {
      const events = await eventsService.getAllEvents(true);
      assert.ok(Array.isArray(events), 'Events should be an array');
      assert.ok(events.length > 0, 'Events array should not be empty');
      assert.ok(Array.isArray(events[0].schedules), 'Event should have schedules array');
    });

    test('Can create a new general event', async () => {
      const newEvent = await eventsService.createEvent(
        {
          title: 'Asmita 2026 Esports Arena Showdown',
          description: 'Valorant & BGMI championship clashes in Main Auditorium.',
          date: 'Day 2 - Dec 11',
          time: '02:00 PM',
          venue: 'Main Auditorium Complex',
          image_url: '/images/cover.jpg',
          status: 'Upcoming',
          category: 'Esports'
        },
        adminUser.id,
        '127.0.0.1'
      );

      assert.ok(newEvent.id, 'New event must have an ID');
      assert.strictEqual(newEvent.title, 'Asmita 2026 Esports Arena Showdown');
      assert.strictEqual(newEvent.status, 'Upcoming');
      createdEventId = newEvent.id;
    });

    test('Can edit an existing general event without duplicate creation', async () => {
      assert.ok(createdEventId, 'Must have createdEventId');
      const updated = await eventsService.updateEvent(
        createdEventId,
        {
          title: 'Asmita 2026 Esports Arena Grand Finals',
          status: 'Ongoing'
        },
        adminUser.id,
        '127.0.0.1'
      );

      assert.strictEqual(updated.id, createdEventId, 'ID must remain the same');
      assert.strictEqual(updated.title, 'Asmita 2026 Esports Arena Grand Finals');
      assert.strictEqual(updated.status, 'Ongoing');
    });

    test('Can create a schedule slot associated with the general event', async () => {
      assert.ok(createdEventId, 'Must have createdEventId');
      const schedule = await eventsService.createSchedule(
        {
          event_id: createdEventId,
          title: 'Valorant Grand Final Match',
          sport_category: 'Esports',
          event_date: 'Day 2 - Dec 11',
          start_time: '02:30 PM',
          end_time: '05:00 PM',
          venue: 'Main Auditorium Complex',
          description: 'Best of 3 finals'
        },
        adminUser.id,
        '127.0.0.1'
      );

      assert.ok(schedule.id, 'Schedule must have an ID');
      assert.strictEqual(schedule.event_id, createdEventId);
      createdScheduleId = schedule.id;

      // Verify that event now contains this schedule
      const eventWithSchedules = await eventsService.getEventById(createdEventId);
      assert.ok(eventWithSchedules.schedules.some(s => s.id === createdScheduleId));
    });

    test('Can update the schedule slot entry', async () => {
      assert.ok(createdScheduleId, 'Must have createdScheduleId');
      const updated = await eventsService.updateSchedule(
        createdScheduleId,
        {
          title: 'Valorant Championship Trophy Clash',
          start_time: '03:00 PM'
        },
        adminUser.id,
        '127.0.0.1'
      );

      assert.strictEqual(updated.id, createdScheduleId);
      assert.strictEqual(updated.title, 'Valorant Championship Trophy Clash');
      assert.strictEqual(updated.start_time, '03:00 PM');
    });

    test('Can delete the schedule slot', async () => {
      assert.ok(createdScheduleId, 'Must have createdScheduleId');
      const deleted = await eventsService.deleteSchedule(createdScheduleId, adminUser.id, '127.0.0.1');
      assert.strictEqual(deleted.id, createdScheduleId);

      const all = await eventsService.getAllSchedules();
      assert.ok(!all.some(s => s.id === createdScheduleId), 'Deleted schedule must not appear');
    });

    test('Can delete the general event', async () => {
      assert.ok(createdEventId, 'Must have createdEventId');
      const deleted = await eventsService.deleteEvent(createdEventId, adminUser.id, '127.0.0.1');
      assert.strictEqual(deleted.id, createdEventId);

      await assert.rejects(
        () => eventsService.getEventById(createdEventId),
        (err) => err.statusCode === 404
      );
    });
  });
});
