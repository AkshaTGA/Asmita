-- Migration 003: Official Asmita 2026 PDF Content Population & Admin CMS Enhancements
-- Source of Truth: Official Asmita 2026 Invitation & Event Information Documents

-- 1. Relax rigid constraints on sports and venues to support complete administrative management
ALTER TABLE sports DROP CONSTRAINT IF EXISTS sports_element_check;
ALTER TABLE venues DROP CONSTRAINT IF EXISTS venues_type_check;

-- 2. Ensure enhanced sports management columns exist
ALTER TABLE sports ADD COLUMN IF NOT EXISTS category VARCHAR(100) DEFAULT 'General';
ALTER TABLE sports ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'published';
ALTER TABLE sports ADD COLUMN IF NOT EXISTS is_published BOOLEAN DEFAULT TRUE;
ALTER TABLE sports ADD COLUMN IF NOT EXISTS venue VARCHAR(150);
ALTER TABLE sports ADD COLUMN IF NOT EXISTS event_date VARCHAR(100);
ALTER TABLE sports ADD COLUMN IF NOT EXISTS event_time VARCHAR(100);
ALTER TABLE sports ADD COLUMN IF NOT EXISTS registration_link TEXT;

-- 3. Upsert Official Site Content from PDFs
INSERT INTO site_content (key, section, value, label, updated_at) VALUES
('site_title', 'general', 'Asmita 2026 — Annual Sports Fest of IIIT Allahabad', 'Site Title', NOW()),
('site_tagline', 'general', 'Divided by Games, United by Asmita', 'Tagline / Slogan', NOW()),
('hero_title', 'hero', 'ASMITA ’26', 'Hero Title', NOW()),
('hero_subtitle', 'hero', 'Annual Inter-College Sports Fest • IIIT Allahabad • 10 – 12 December 2026. Divided by Games, United by Asmita.', 'Hero Subtitle', NOW()),
('about_text', 'about', 'Asmita is the Annual Sports Fest of IIIT Allahabad. As one of the largest collegiate sports fests in India, it is a medium to promote sports and healthy sportsmanship in young minds. Featuring 15 sports over 3 days (10–12 December 2026).', 'About Fest', NOW()),
('event_dates', 'general', '10 – 12 December 2026', 'Event Dates', NOW()),
('event_duration', 'general', '3 Days', 'Duration', NOW()),
('slogan', 'general', 'Divided by Games, United by Asmita', 'Official Slogan', NOW()),
('institution', 'general', 'IIIT Allahabad', 'Host Institution', NOW()),
('contact_email', 'contact', 'asmita@iiita.ac.in', 'Official Contact Email', NOW()),
('contact_phone', 'contact', '+91 84206 34559 / +91 77428 49007 / +91 82698 89990', 'Contact Phone Numbers', NOW()),
('contact_address', 'contact', 'Indian Institute of Information Technology Allahabad, Devghat, Jhalwa, Prayagraj, Uttar Pradesh - 211015', 'Address', NOW()),
('admin_email', 'admin', 'osc@iiita.ac.in', 'Admin Contact Email', NOW())
ON CONFLICT (key) DO NOTHING;

-- 4. Upsert the 15 Official Sports Disciplines from PDF Page 2
-- ID 1: Basketball
INSERT INTO sports (id, name, element, category, description, rules_summary, min_players_per_team, max_players_per_team, scoring_type, icon, image_url, venue, event_date, is_published)
VALUES (1, 'Basketball', 'fire', 'Ball Games', 'High-intensity 5v5 court basketball tournament under the Fire banner.', '4 quarters of 10 minutes each. Shot clock 24 seconds. FIBA rules apply.', 5, 12, 'points', 'Flame', '/images/basketball.jpg', 'Fire Arena', '10 - 12 December 2026', TRUE)
ON CONFLICT (id) DO NOTHING;

-- ID 2: Football
INSERT INTO sports (id, name, element, category, description, rules_summary, min_players_per_team, max_players_per_team, scoring_type, icon, image_url, venue, event_date, is_published)
VALUES (2, 'Football', 'earth', 'Ball Games', 'The ultimate turf showdown. 11v11 football embodying resilience and teamwork.', '2 halves of 45 minutes. Standard FIFA rules apply with 3 points for a win.', 11, 18, 'goals', 'Shield', '/images/football.jpg', 'Earth Ground', '10 - 12 December 2026', TRUE)
ON CONFLICT (id) DO NOTHING;

-- ID 3: Aquatics (formerly Swimming)
INSERT INTO sports (id, name, element, category, description, rules_summary, min_players_per_team, max_players_per_team, scoring_type, icon, image_url, venue, event_date, is_published)
VALUES (3, 'Aquatics', 'water', 'Aquatics', 'Aquatic supremacy: Freestyle, Butterfly, Breaststroke, and Relay races.', 'Olympic 50m pool regulations. Electronic touch-pad timing.', 1, 8, 'timing', 'Waves', '/images/swimming.jpg', 'Water Court', '10 - 12 December 2026', TRUE)
ON CONFLICT (id) DO NOTHING;

-- ID 4: Badminton
INSERT INTO sports (id, name, element, category, description, rules_summary, min_players_per_team, max_players_per_team, scoring_type, icon, image_url, venue, event_date, is_published)
VALUES (4, 'Badminton', 'air', 'Racket Sports', 'Lightning-fast rallies and agility on synthetic indoor courts. Men & Women Singles & Doubles.', 'BWF standard rules. Best of 3 sets of 21 points each.', 1, 4, 'sets', 'Wind', '/images/cover.jpg', 'Air Arena', '10 - 12 December 2026', TRUE)
ON CONFLICT (id) DO NOTHING;

-- ID 5: Athletics
INSERT INTO sports (id, name, element, category, description, rules_summary, min_players_per_team, max_players_per_team, scoring_type, icon, image_url, venue, event_date, is_published)
VALUES (5, 'Athletics', 'ether', 'Track & Field', 'Track and field sprints (100m, 200m, 400m), hurdles, long jump, and 4x100m relays.', 'Standard World Athletics event metrics. Photo finish precision.', 1, 15, 'points', 'Sparkles', '/images/cover.jpg', 'Ether Stadium', '10 - 12 December 2026', TRUE)
ON CONFLICT (id) DO NOTHING;

-- ID 6: Cricket
INSERT INTO sports (id, name, element, category, description, rules_summary, min_players_per_team, max_players_per_team, scoring_type, icon, image_url, venue, event_date, is_published)
VALUES (6, 'Cricket', 'earth', 'Field Sports', 'Inter-collegiate limited overs T20 cricket tournament on full turf pitch.', 'Standard ICC T20 regulations with powerplays and super-over tie-breakers.', 11, 16, 'runs', 'Shield', '/images/cover.jpg', 'Earth Ground', '10 - 12 December 2026', TRUE)
ON CONFLICT (id) DO NOTHING;

-- ID 7: Kabaddi
INSERT INTO sports (id, name, element, category, description, rules_summary, min_players_per_team, max_players_per_team, scoring_type, icon, image_url, venue, event_date, is_published)
VALUES (7, 'Kabaddi', 'fire', 'Contact Sports', 'Traditional contact combat on mat courts. High-octane raids, super tackles, and bonuses.', '2 halves of 20 minutes each with Pro Kabaddi standard mat rules.', 7, 12, 'points', 'Flame', '/images/kabbadi.jpg', 'Fire Arena', '10 - 12 December 2026', TRUE)
ON CONFLICT (id) DO NOTHING;

-- ID 8: Lawn Tennis
INSERT INTO sports (id, name, element, category, description, rules_summary, min_players_per_team, max_players_per_team, scoring_type, icon, image_url, venue, event_date, is_published)
VALUES (8, 'Lawn Tennis', 'air', 'Racket Sports', 'Championship outdoor synthetic hard court tennis tournament. Men & Women Singles & Doubles.', 'ITF rules. Best of 3 sets with standard tie-break at 6-6.', 1, 4, 'sets', 'Wind', '/images/cover.jpg', 'Outdoor Tennis Courts', '10 - 12 December 2026', TRUE)
ON CONFLICT (id) DO NOTHING;

-- ID 9: Squash
INSERT INTO sports (id, name, element, category, description, rules_summary, min_players_per_team, max_players_per_team, scoring_type, icon, image_url, venue, event_date, is_published)
VALUES (9, 'Squash', 'fire', 'Racket Sports', 'Intense indoor glass-back squash competition demanding supreme stamina and reflex speed.', 'WSF standard rules. Point-a-rally to 11 points, best of 5 games.', 1, 3, 'sets', 'Flame', '/images/cover.jpg', 'Indoor Squash Complex', '10 - 12 December 2026', TRUE)
ON CONFLICT (id) DO NOTHING;

-- ID 10: Table Tennis
INSERT INTO sports (id, name, element, category, description, rules_summary, min_players_per_team, max_players_per_team, scoring_type, icon, image_url, venue, event_date, is_published)
VALUES (10, 'Table Tennis', 'air', 'Indoor Sports', 'Rapid-fire ping pong showdown across team and individual brackets.', 'ITTF rules. 11 points per game, best of 5 games per match.', 1, 4, 'sets', 'Wind', '/images/cover.jpg', 'Student Activity Centre', '10 - 12 December 2026', TRUE)
ON CONFLICT (id) DO NOTHING;

-- ID 11: Volleyball
INSERT INTO sports (id, name, element, category, description, rules_summary, min_players_per_team, max_players_per_team, scoring_type, icon, image_url, venue, event_date, is_published)
VALUES (11, 'Volleyball', 'air', 'Ball Games', 'Dynamic 6v6 aerial sport featuring fierce spikes, blocks, and clutch digs.', 'FIVB rules. Best of 3 sets to 25 points (deciding set to 15).', 6, 12, 'sets', 'Wind', '/images/volleyball.jpg', 'Air Arena Courts', '10 - 12 December 2026', TRUE)
ON CONFLICT (id) DO NOTHING;

-- ID 12: Powerlifting
INSERT INTO sports (id, name, element, category, description, rules_summary, min_players_per_team, max_players_per_team, scoring_type, icon, image_url, venue, event_date, is_published)
VALUES (12, 'Powerlifting', 'earth', 'Strength Sports', 'Feats of raw strength competing in Squat, Bench Press, and Deadlift categories across weight classes.', 'IPF rules. 3 attempts per lift; highest valid weight totaled for final score.', 1, 6, 'weight', 'Shield', '/images/cover.jpg', 'Campus Gym & Fitness Hub', '10 - 12 December 2026', TRUE)
ON CONFLICT (id) DO NOTHING;

-- ID 13: Kho-Kho
INSERT INTO sports (id, name, element, category, description, rules_summary, min_players_per_team, max_players_per_team, scoring_type, icon, image_url, venue, event_date, is_published)
VALUES (13, 'Kho-Kho', 'air', 'Traditional Sports', 'Fast-paced Indian traditional pursuit tag game testing sprinting, dodging, and spatial reflex.', '2 innings per match. Each inning contains 9-minute chasing and defending turns.', 9, 12, 'points', 'Wind', '/images/cover.jpg', 'Main Athletic Ground', '10 - 12 December 2026', TRUE)
ON CONFLICT (id) DO NOTHING;

-- ID 14: Chess
INSERT INTO sports (id, name, element, category, description, rules_summary, min_players_per_team, max_players_per_team, scoring_type, icon, image_url, venue, event_date, is_published)
VALUES (14, 'Chess', 'ether', 'Mind Sports', 'Battle of collegiate intellects: Classical and Rapid Swiss-system tournament rounds.', 'FIDE laws of chess. Time control 25 min + 10 sec increment per move.', 1, 4, 'points', 'Sparkles', '/images/cover.jpg', 'Main Auditorium Hall', '10 - 12 December 2026', TRUE)
ON CONFLICT (id) DO NOTHING;

-- ID 15: Carrom
INSERT INTO sports (id, name, element, category, description, rules_summary, min_players_per_team, max_players_per_team, scoring_type, icon, image_url, venue, event_date, is_published)
VALUES (15, 'Carrom', 'ether', 'Indoor Sports', 'Precision striking board tournament: Men & Women Singles and Doubles boards.', 'All India Carrom Federation regulations. 25 points or 8 boards per set.', 1, 4, 'points', 'Sparkles', '/images/cover.jpg', 'Student Activity Centre', '10 - 12 December 2026', TRUE)
ON CONFLICT (id) DO NOTHING;

-- Reset sports sequence
SELECT setval('sports_id_seq', (SELECT MAX(id) FROM sports));

-- 5. Upsert Official Coordinators & Sports Council from PDF Page 3
-- Non-destructive initial seed
-- DELETE FROM team_members;
INSERT INTO team_members (id, name, role, phone, email, image_url, social_link, display_order) VALUES
(1, 'Ayush Anand', 'Overall Coordinator', '+91 84206 34559', 'iit2024246@iiita.ac.in', '/images/cover.jpg', '', 1),
(2, 'Himanshu Sharma', 'Overall Coordinator', '+91 77428 49007', 'imb2025021@iiita.ac.in', '/images/cover.jpg', '', 2),
(3, 'Akshay Kumar', 'Hospitality Coordinator', '+91 74494 01773', 'iit2024204@iiita.ac.in', '/images/cover.jpg', '', 3),
(4, 'Sudhanshu', 'PR Coordinator', '+91 98919 07290', 'iit2024081@iiita.ac.in', '/images/cover.jpg', '', 4),
(5, 'Rehan Farishta', 'President, Sports Council', '+91 82698 89990', 'iit2024267@iiita.ac.in', '/images/cover.jpg', '', 5)
ON CONFLICT (id) DO NOTHING;

SELECT setval('team_members_id_seq', (SELECT MAX(id) FROM team_members));

-- 6. Upsert Official Registration Cards from PDF 1 & PDF 2
-- Non-destructive initial seed
-- DELETE FROM registration_cards;
INSERT INTO registration_cards (id, title, event_name, team_size, fee, deadline, registration_url, description, is_open) VALUES
(1, 'Full Delegate Pass (With Stay & Food)', 'Contingent / Outstation Delegation', 'Valid for 3 Days (10-12 Dec)', '₹ 2,100 + gst', 'December 5, 2026', '/sports', 'Includes Accommodation (3 days), Food (3 days), Welcome Goodies, and Local Transport. Valid for all events.', TRUE),
(2, 'Athlete Participation Pass (Without Stay)', 'Individual & Team Participants', 'Valid for 3 Days (10-12 Dec)', '₹ 750 + gst', 'December 8, 2026', '/sports', 'Includes Welcome Goodies, Refreshments, and official participation access for Trophies, Medals and more.', TRUE)
ON CONFLICT (id) DO NOTHING;

SELECT setval('registration_cards_id_seq', (SELECT MAX(id) FROM registration_cards));

-- 7. Insert Initial Sample Match Fixtures across sports if none exist
INSERT INTO matches (sport_id, team_a_id, team_b_id, venue_id, scheduled_start, scheduled_end, status, current_score_a, current_score_b, score_details, round_name)
SELECT 1, 1, 2, 1, '2026-12-10 10:00:00+05:30', '2026-12-10 11:30:00+05:30', 'UPCOMING', '0', '0', '{"quarter": "Not Started"}'::jsonb, 'Group Stage - Match 1'
WHERE NOT EXISTS (SELECT 1 FROM matches WHERE id = 1);

INSERT INTO matches (sport_id, team_a_id, team_b_id, venue_id, scheduled_start, scheduled_end, status, current_score_a, current_score_b, score_details, round_name)
SELECT 2, 5, 6, 2, '2026-12-10 14:00:00+05:30', '2026-12-10 15:45:00+05:30', 'UPCOMING', '0', '0', '{"half": "First Half"}'::jsonb, 'Quarter-Final 1'
WHERE NOT EXISTS (SELECT 1 FROM matches WHERE id = 2);

INSERT INTO matches (sport_id, team_a_id, team_b_id, venue_id, scheduled_start, scheduled_end, status, current_score_a, current_score_b, score_details, round_name)
SELECT 1, 1, 4, 1, '2026-12-11 11:00:00+05:30', '2026-12-11 12:00:00+05:30', 'UPCOMING', '0', '0', '{"half": "Not Started"}'::jsonb, 'Group Stage - Match 2'
WHERE NOT EXISTS (SELECT 1 FROM matches WHERE id = 3);
