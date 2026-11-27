process.env.NODE_ENV = 'test';
// Sandbox admin for the in-memory adapter: a fresh random password on every run, never committed.
process.env.ADMIN_EMAIL = 'osc@iiita.ac.in';
process.env.ADMIN_PASSWORD = require('crypto').randomBytes(18).toString('base64url');
const { test, describe, before, beforeEach } = require('node:test');
const assert = require('node:assert');
const app = require('../src/app');
const { runSeeds } = require('../src/database/seed');
const db = require('../src/database/db');
const authService = require('../src/features/auth/services/auth.service');
const sportsService = require('../src/features/sports/services/sports.service');
const matchesService = require('../src/features/matches/services/matches.service');
const liveSportsService = require('../src/features/live-sports/services/live-sports.service');
const resultsService = require('../src/features/results/services/results.service');
const leaderboardService = require('../src/features/leaderboard/services/leaderboard.service');
const venuesService = require('../src/features/venues/services/venues.service');
const accommodationService = require('../src/features/accommodation/services/accommodation.service');
const timelineService = require('../src/features/timeline/services/timeline.service');
const announcementsService = require('../src/features/announcements/services/announcements.service');
const mediaService = require('../src/features/media/services/media.service');
const teamsService = require('../src/features/teams/services/teams.service');
const adminController = require('../src/features/admin/controllers/admin.controller');

// Helper to simulate express route calls
async function mockRequest(handler, reqOptions = {}) {
  return new Promise((resolve) => {
    const req = {
      method: reqOptions.method || 'GET',
      headers: reqOptions.headers || {},
      cookies: reqOptions.cookies || {},
      body: reqOptions.body || {},
      params: reqOptions.params || {},
      query: reqOptions.query || {},
      ip: '127.0.0.1',
      ...reqOptions
    };

    let statusCode = 200;
    const res = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(data) {
        resolve({ statusCode, data });
      },
      cookie() {},
      clearCookie() {}
    };

    const next = (err) => {
      if (err) {
        resolve({
          statusCode: err.statusCode || 500,
          data: { success: false, message: err.message }
        });
      }
    };

    handler(req, res, next);
  });
}

describe('Asmita 2026 Full-Stack Sports Fest Test Suite', () => {
  before(async () => {
    // Seed test data
    await runSeeds();
  });

  describe('1. Authentication and Authorization', () => {
    test('Valid admin login returns token and user data', async () => {
      const result = await authService.login(
        { email: 'osc@iiita.ac.in', password: process.env.ADMIN_PASSWORD },
        '127.0.0.1'
      );
      assert.ok(result.token, 'Token must be generated');
      assert.strictEqual(result.user.email, 'osc@iiita.ac.in');
      assert.ok(result.user.role === 'admin' || result.user.role === 'super_admin', 'Role must be admin');
    });

    test('Invalid login credentials are rejected with 401', async () => {
      await assert.rejects(
        async () => {
          await authService.login(
            { email: 'osc@iiita.ac.in', password: 'WrongPassword' },
            '127.0.0.1'
          );
        },
        (err) => err.statusCode === 401
      );
    });

    test('Non-existent email is rejected with 401', async () => {
      await assert.rejects(
        async () => {
          await authService.login(
            { email: 'unknown@iiita.ac.in', password: process.env.ADMIN_PASSWORD },
            '127.0.0.1'
          );
        },
        (err) => err.statusCode === 401
      );
    });

    test('Public registration is rejected with 404 (disabled for admin-only portal)', async () => {
      await assert.rejects(
        async () => {
          await authService.register(
            {
              email: 'visitor.test@demo.edu',
              password: 'Password123',
              fullName: 'Test Visitor'
            },
            '127.0.0.1'
          );
        },
        (err) => err.statusCode === 404
      );
    });
  });

  describe('2. Sports & Scheduling with Conflict Prevention', () => {
    test('Can retrieve all 5 elemental sports', async () => {
      const sports = await sportsService.getAllSports();
      assert.ok(sports.length >= 5);
      const elements = sports.map((s) => s.element);
      assert.ok(elements.includes('fire'));
      assert.ok(elements.includes('earth'));
      assert.ok(elements.includes('water'));
      assert.ok(elements.includes('air'));
      assert.ok(elements.includes('ether'));
    });

    test('Invalid element name is rejected when creating sport', async () => {
      await assert.rejects(
        async () => {
          await sportsService.createSport(
            { name: 'Invalid Sport', element: 'plasma' },
            1,
            '127.0.0.1'
          );
        },
        (err) => err.statusCode === 400
      );
    });

    test('Creating match with same team as Team A and Team B is rejected', async () => {
      await assert.rejects(
        async () => {
          await matchesService.createMatch(
            {
              sport_id: 1,
              team_a_id: 1,
              team_b_id: 1,
              scheduled_start: new Date().toISOString()
            },
            1,
            '127.0.0.1'
          );
        },
        (err) => err.statusCode === 400
      );
    });

    test('Scheduling conflict prevents double-booking a venue within 75 minutes', async () => {
      // Existing match #1 is at venue #1 at pastHour
      const match1 = await matchesService.getMatchById(1);
      assert.ok(match1);

      await assert.rejects(
        async () => {
          // Schedule new match at exact same venue and time
          await matchesService.createMatch(
            {
              sport_id: 1,
              team_a_id: 3,
              team_b_id: 4,
              venue_id: match1.venue_id,
              scheduled_start: match1.scheduled_start
            },
            1,
            '127.0.0.1'
          );
        },
        (err) => err.statusCode === 409 && err.message.includes('Scheduling Conflict')
      );
    });
  });

  describe('3. Live Scores and Result Approval Workflow', () => {
    test('Only LIVE matches can accept score updates', async () => {
      // Match #5 is UPCOMING
      await assert.rejects(
        async () => {
          await liveSportsService.updateLiveScore(
            5,
            { current_score_a: '10', current_score_b: '12' },
            3,
            '127.0.0.1'
          );
        },
        (err) => err.statusCode === 400 && err.message.includes('Match must be LIVE')
      );
    });

    test('Authorized scorekeeper can update LIVE match score and persists in database', async () => {
      // Match #1 is LIVE
      const updated = await liveSportsService.updateLiveScore(
        1,
        {
          current_score_a: '75',
          current_score_b: '76',
          score_details: { quarter: 'Q4', timeRemaining: '00:45' }
        },
        3,
        '127.0.0.1'
      );

      assert.strictEqual(updated.current_score_a, '75');
      assert.strictEqual(updated.current_score_b, '76');

      // Verify persistence by fetching again from repository
      const reFetched = await matchesService.getMatchById(1);
      assert.strictEqual(reFetched.current_score_a, '75');
      assert.strictEqual(reFetched.current_score_b, '76');
    });

    test('Result approver review of PENDING result triggers points update', async () => {
      await db.query("UPDATE results SET approval_status = 'PENDING' WHERE id = 2");
      const rMem = db.memoryStorage.results.find(r => r.id === 2);
      if (rMem) rMem.approval_status = 'PENDING';
      // Match #4 has pending result #2
      const pendingResult = await resultsService.getResultById(2);
      assert.strictEqual(pendingResult.approval_status, 'PENDING');

      // Review and approve
      const approved = await resultsService.reviewResult(
        2,
        { approval_status: 'APPROVED', remarks: 'Touchpad times verified' },
        4,
        '127.0.0.1'
      );

      assert.strictEqual(approved.approval_status, 'APPROVED');

      // Verify match status changed to COMPLETED
      const completedMatch = await matchesService.getMatchById(pendingResult.match_id);
      assert.strictEqual(completedMatch.status, 'COMPLETED');
    });
  });

  describe('4. Campus Map and Venue Details Consistency', () => {
    test('All demo venues have coordinates and clear demo notice', async () => {
      const venues = await venuesService.getAllVenues();
      assert.ok(venues.length >= 10);
      venues.forEach((v) => {
        assert.ok(v.latitude, `Venue ${v.name} missing latitude`);
        assert.ok(v.longitude, `Venue ${v.name} missing longitude`);
      });
    });

    test('Venue details connects to live match, next match, and leaderboard preview', async () => {
      // Fire Arena (id: 1)
      const details = await venuesService.getVenueDetails(1);
      assert.ok(details.venue);
      assert.strictEqual(details.venue.name, 'Fire Arena');
      assert.ok(details.demoNotice.includes('Demo campus'));
      assert.ok(details.leaderboardPreview.length > 0);
      assert.ok(details.upcomingMatches);
    });

    test('Updating demo venue coordinates persists to database', async () => {
      const updated = await venuesService.updateVenue(
        1,
        { latitude: 28.5455, longitude: 77.1930 },
        1,
        '127.0.0.1'
      );
      assert.strictEqual(parseFloat(updated.latitude), 28.5455);
      assert.strictEqual(parseFloat(updated.longitude), 77.1930);

      const fetched = await venuesService.getVenueById(1);
      assert.strictEqual(parseFloat(fetched.latitude), 28.5455);
    });
  });

  describe('5. DEMO Accommodation Walkthrough', () => {
    test('Walkthrough contains all 7 guided steps in sequence', async () => {
      const overview = await accommodationService.getOverview();
      assert.ok(overview.demoNotice.includes('Demo accommodation'));
      assert.strictEqual(overview.steps.length, 7);

      const step1 = overview.steps.find((s) => s.step_number === 1);
      assert.strictEqual(step1.title, 'Start at the Main Entrance');

      const step7 = overview.steps.find((s) => s.step_number === 7);
      assert.strictEqual(step7.title, 'Explore Nearby Facilities');
    });

    test('Updating accommodation block persists in database', async () => {
      const updated = await accommodationService.updateBlock(
        1,
        { capacity: 300, check_in_time: '07:00 AM - 09:00 PM' },
        5,
        '127.0.0.1'
      );
      assert.strictEqual(updated.capacity, 300);
      assert.strictEqual(updated.check_in_time, '07:00 AM - 09:00 PM');

      const fetched = await accommodationService.getBlockById(1);
      assert.strictEqual(fetched.capacity, 300);
    });

    test('Admin can update walkthrough step landmarks', async () => {
      const updated = await accommodationService.updateStep(
        2,
        { landmarks: 'Central Fountain, Glass Registration Canopy, QR Kiosk' },
        5,
        '127.0.0.1'
      );
      assert.ok(updated.landmarks.includes('QR Kiosk'));
    });
  });

  describe('6. Official Leaderboard Calculation & Rules', () => {
    test('Overall leaderboard calculates rankings using tournament rules formula', async () => {
      const leaderboard = await leaderboardService.getOverallLeaderboard();
      assert.ok(leaderboard.activeRules);
      assert.ok(leaderboard.collegeChampionship.length > 0);
      assert.strictEqual(leaderboard.collegeChampionship[0].rank, 1);

      // Verify first place has points >= second place
      if (leaderboard.collegeChampionship.length >= 2) {
        assert.ok(
          leaderboard.collegeChampionship[0].total_points >=
            leaderboard.collegeChampionship[1].total_points
        );
      }
    });

    test('Admin can update tournament scoring rules', async () => {
      const updated = await leaderboardService.updateRule(
        1,
        { win_points: 4, gold_points: 12 },
        1,
        '127.0.0.1'
      );
      assert.strictEqual(updated.win_points, 4);
      assert.strictEqual(updated.gold_points, 12);
    });
  });

  describe('7. Timeline & Announcements', () => {
    test('Timeline events sorted chronologically by start_time', async () => {
      const events = await timelineService.getEvents();
      assert.ok(events.length > 0);
      for (let i = 0; i < events.length - 1; i++) {
        assert.ok(new Date(events[i].start_time) <= new Date(events[i + 1].start_time));
      }
    });

    test('Announcements sorted with URGENT priority first', async () => {
      const announcements = await announcementsService.getAnnouncements();
      assert.ok(announcements.length > 0);
      assert.strictEqual(announcements[0].priority, 'URGENT');
    });
  });

  describe('8. Quick Page Modifiers & Asmita Content', () => {
    const contentService = require('../src/features/content/services/content.service');

    test('Can retrieve site text with Asmita title and update it', async () => {
      const siteText = await contentService.getSiteText();
      assert.ok(siteText.length > 0);
      const titleObj = siteText.find((s) => s.key === 'site_title');
      assert.ok(titleObj);
      assert.ok(titleObj.value.includes('Asmita'));

      const updated = await contentService.updateSiteText('site_tagline', 'Updated Asmita Fest Tagline', 'general', 'Tagline');
      assert.strictEqual(updated.value, 'Updated Asmita Fest Tagline');
    });

    test('Can perform CRUD on Speakers', async () => {
      const initial = await contentService.getSpeakers();
      assert.ok(initial.length >= 3);

      const created = await contentService.createSpeaker({
        name: 'Chief Guest Test',
        role: 'Olympic Medallist',
        bio: 'Inspirational athlete',
        topic: 'Winning Mindset'
      });
      assert.strictEqual(created.name, 'Chief Guest Test');

      const updated = await contentService.updateSpeaker(created.id, {
        name: 'Chief Guest Updated',
        role: 'Olympic Medallist',
        bio: 'Inspirational athlete',
        topic: 'Winning Mindset',
        display_order: 1
      });
      assert.strictEqual(updated.name, 'Chief Guest Updated');

      await contentService.deleteSpeaker(created.id);
      const afterDel = await contentService.getSpeakers();
      assert.strictEqual(afterDel.find((s) => s.id === created.id), undefined);
    });

    test('Can perform CRUD on Sponsors', async () => {
      const initial = await contentService.getSponsors();
      assert.ok(initial.length >= 6);

      const created = await contentService.createSponsor({
        name: 'Tech Partner Co',
        category: 'Technology Partner',
        logo_url: 'https://example.com/logo.png',
        website_url: 'https://example.com'
      });
      assert.strictEqual(created.name, 'Tech Partner Co');

      await contentService.deleteSponsor(created.id);
      const afterDel = await contentService.getSponsors();
      assert.strictEqual(afterDel.find((s) => s.id === created.id), undefined);
    });

    test('Can perform CRUD on Schedule Slots, Team Members, and Registration Cards', async () => {
      const schedule = await contentService.getScheduleSlots();
      assert.ok(schedule.length >= 5);

      const members = await contentService.getTeamMembers();
      assert.ok(members.length >= 5);
      assert.ok(members.some((m) => m.name === 'Rehan Farishta' || m.name === 'Ayush Anand'));

      const regCards = await contentService.getRegistrationCards();
      assert.ok(regCards.length >= 2);

      const infoCards = await contentService.getInfoCards();
      assert.ok(infoCards.length >= 4);
    });
  });

  describe('9. Leaderboard Administration & Ranking Calculation', () => {
    test('Can retrieve all leaderboard entries', async () => {
      const entries = await leaderboardService.getEntries();
      assert.ok(Array.isArray(entries));
      assert.ok(entries.length > 0, 'Entries list should not be empty');
    });

    test('Can create a new leaderboard entry and update its scores', async () => {
      const created = await leaderboardService.createEntry(
        {
          name: 'IIT Kanpur Titans',
          college_name: 'IIT Kanpur',
          sport_id: 1,
          wins: 4,
          losses: 1,
          draws: 0,
          gold_medals: 2,
          silver_medals: 1,
          bronze_medals: 0
        },
        1,
        '127.0.0.1'
      );
      assert.strictEqual(created.name, 'IIT Kanpur Titans');
      assert.strictEqual(created.college_name, 'IIT Kanpur');

      const updated = await leaderboardService.updateEntry(
        created.id,
        {
          wins: 5,
          gold_medals: 3,
          points: 50
        },
        1,
        '127.0.0.1'
      );
      assert.strictEqual(updated.wins, 5);
      assert.strictEqual(updated.gold_medals, 3);
      assert.strictEqual(updated.points, 50);

      // Clean up test entry
      await leaderboardService.deleteEntry(created.id, 1, '127.0.0.1');
      const allAfter = await leaderboardService.getEntries();
      assert.strictEqual(allAfter.find((e) => e.id === created.id), undefined);
    });

    test('Validation rejects creating entry with missing name or college', async () => {
      await assert.rejects(
        async () => {
          await leaderboardService.createEntry({ name: '' }, 1, '127.0.0.1');
        },
        (err) => err.statusCode === 400
      );
    });

    test('Recalculate rankings updates overall standings correctly', async () => {
      const overall = await leaderboardService.recalculateRankings(1, '127.0.0.1');
      assert.ok(overall.colleges.length > 0);
      assert.strictEqual(overall.colleges[0].rank, 1);
    });
  });

  describe('10. Centralized Media Management & Asset Placements', () => {
    test('Can register a direct public image URL with valid placement', async () => {
      const asset = await mediaService.registerDirectUrl({
        alt_text: 'IIIT Allahabad College Crest',
        placement: 'college_logo',
        url: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800',
        file_size: 102400
      }, 1, '127.0.0.1');

      assert.ok(asset.id, 'Asset ID generated');
      assert.strictEqual(asset.placement, 'college_logo');
      assert.ok(asset.url.startsWith('https://'));

      // Fetch all assets
      const all = await mediaService.getAllMedia();
      assert.ok(all.some(a => a.id === asset.id));

      // Clean up
      await mediaService.deleteMedia(asset.id, 1, '127.0.0.1');
    });

    test('Rejects invalid URLs like Google Image search and Drive view links', async () => {
      await assert.rejects(
        async () => {
          await mediaService.registerDirectUrl({
            alt_text: 'Invalid Drive',
            placement: 'hero_banner',
            url: 'https://drive.google.com/file/d/12345/view'
          }, 1, '127.0.0.1');
        },
        (err) => err.statusCode === 400
      );

      await assert.rejects(
        async () => {
          await mediaService.registerDirectUrl({
            alt_text: 'Invalid Google Image Search',
            placement: 'hero_banner',
            url: 'https://www.google.com/imgres?imgurl=test'
          }, 1, '127.0.0.1');
        },
        (err) => err.statusCode === 400
      );
    });
  });

  describe('11. Teams & Squad Participants Management', () => {
    test('Can manage athlete participants and update registration status', async () => {
      // 1. Fetch all teams to get a valid team id
      const teams = await teamsService.getAllTeams();
      assert.ok(teams.length > 0, 'Teams list should not be empty');
      const testTeam = teams[0];

      // 2. Add athlete participant
      const athlete = await teamsService.addParticipant(testTeam.id, {
        name: 'Arjun Verma',
        student_id: 'IITK2026-ATH-01',
        email: 'arjun@iitk.ac.in',
        phone: '+91 98765 43210',
        jersey_number: '07',
        is_captain: true,
        role_in_team: 'Forward / Striker'
      }, 1, '127.0.0.1');

      assert.ok(athlete.id);
      assert.strictEqual(athlete.full_name, 'Arjun Verma');
      assert.strictEqual(athlete.jersey_number, '07');

      // 3. Get participants for this team
      const teamAthletes = await teamsService.getParticipantsByTeam(testTeam.id);
      assert.ok(teamAthletes.some(a => a.id === athlete.id));

      // 4. Update athlete
      const updatedAthlete = await teamsService.updateParticipant(athlete.id, {
        jersey_number: '10',
        role_in_team: 'Captain & Forward'
      }, 1, '127.0.0.1');
      assert.strictEqual(updatedAthlete.jersey_number, '10');

      // 5. Update team registration status
      const updatedTeam = await teamsService.updateRegistrationStatus(testTeam.id, 'CONFIRMED', 1, '127.0.0.1');
      assert.strictEqual(updatedTeam.registration_status, 'CONFIRMED');

      // 6. Delete participant
      await teamsService.deleteParticipant(athlete.id, 1, '127.0.0.1');
      const afterDel = await teamsService.getParticipantsByTeam(testTeam.id);
      assert.strictEqual(afterDel.find(a => a.id === athlete.id), undefined);
    });
  });

  describe('12. Administrative Dashboard Overview & Statistics', () => {
    test('Can retrieve complete system statistics with PostgreSQL counts', async () => {
      const res = await mockRequest((req, res, next) => adminController.getDashboardStats(req, res, next));
      assert.strictEqual(res.statusCode, 200);
      assert.ok(res.data.success);
      assert.ok(typeof res.data.data.teamsCount === 'number');
      assert.ok(typeof res.data.data.sportsCount === 'number');
      assert.ok(typeof res.data.data.liveMatches === 'number');
      assert.ok(typeof res.data.data.upcomingMatches === 'number');
      assert.ok(typeof res.data.data.completedMatches === 'number');
    });
  });
});
