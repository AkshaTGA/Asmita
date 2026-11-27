-- ========================================================
-- ASMITA 2026 DATABASE COMPLETE SETUP SCRIPT FOR PSQL & PGADMIN
-- Tagline: "Annual Sports Fest of IIIT Allahabad"
-- ========================================================

-- Run this entire file in psql or pgAdmin Query Tool to create
-- all tables, foreign keys, and seed all Asmita 2026 demo data in one step.

-- Optional: If running as superuser to create database from scratch:
-- CREATE DATABASE asmita_db;
-- \c asmita_db;

-- ========================================================
-- SECTION 1: SCHEMAS & TABLES DEFINITION
-- ========================================================

-- ASMITA: "Annual Sports Fest of IIIT Allahabad"
-- Database Migration: 001_initial_schema.sql

-- 1. Roles Table
CREATE TABLE IF NOT EXISTS roles (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50) UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Users Table
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  phone VARCHAR(20),
  role_id INTEGER REFERENCES roles(id) ON DELETE RESTRICT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Sports Table
CREATE TABLE IF NOT EXISTS sports (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,
  element VARCHAR(20) NOT NULL CHECK (element IN ('fire', 'earth', 'water', 'air', 'ether', 'agni', 'prithvi', 'jal', 'vayu', 'akash')),
  description TEXT,
  rules_summary TEXT,
  min_players_per_team INTEGER DEFAULT 1,
  max_players_per_team INTEGER DEFAULT 15,
  scoring_type VARCHAR(30) DEFAULT 'points',
  icon VARCHAR(50),
  image_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Venues Table (Demo Campus Facilities & Sports Venues)
CREATE TABLE IF NOT EXISTS venues (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,
  type VARCHAR(30) NOT NULL CHECK (type IN ('sports_venue', 'facility')),
  element VARCHAR(20) CHECK (element IN ('fire', 'earth', 'water', 'air', 'ether')),
  sport_id INTEGER REFERENCES sports(id) ON DELETE SET NULL,
  description TEXT,
  directions_from_entrance TEXT,
  latitude NUMERIC(9,6) NOT NULL,
  longitude NUMERIC(9,6) NOT NULL,
  image_url TEXT,
  status VARCHAR(20) DEFAULT 'active',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Teams Table
CREATE TABLE IF NOT EXISTS teams (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  short_code VARCHAR(10) NOT NULL,
  sport_id INTEGER REFERENCES sports(id) ON DELETE CASCADE,
  college_name VARCHAR(150) NOT NULL,
  captain_name VARCHAR(100),
  captain_contact VARCHAR(50),
  logo_url TEXT,
  matches_played INTEGER DEFAULT 0,
  wins INTEGER DEFAULT 0,
  losses INTEGER DEFAULT 0,
  draws INTEGER DEFAULT 0,
  points INTEGER DEFAULT 0,
  gold_medals INTEGER DEFAULT 0,
  silver_medals INTEGER DEFAULT 0,
  bronze_medals INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT unique_team_per_sport UNIQUE (name, sport_id)
);

-- 6. Participants Table
CREATE TABLE IF NOT EXISTS participants (
  id SERIAL PRIMARY KEY,
  team_id INTEGER REFERENCES teams(id) ON DELETE CASCADE,
  full_name VARCHAR(100) NOT NULL,
  jersey_number INTEGER,
  role VARCHAR(50) DEFAULT 'player',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. Matches Table
CREATE TABLE IF NOT EXISTS matches (
  id SERIAL PRIMARY KEY,
  sport_id INTEGER REFERENCES sports(id) ON DELETE CASCADE,
  team_a_id INTEGER REFERENCES teams(id) ON DELETE CASCADE,
  team_b_id INTEGER REFERENCES teams(id) ON DELETE CASCADE,
  venue_id INTEGER REFERENCES venues(id) ON DELETE SET NULL,
  scheduled_start TIMESTAMP WITH TIME ZONE NOT NULL,
  scheduled_end TIMESTAMP WITH TIME ZONE,
  status VARCHAR(20) DEFAULT 'UPCOMING' CHECK (status IN ('UPCOMING', 'LIVE', 'COMPLETED', 'POSTPONED', 'CANCELLED')),
  current_score_a VARCHAR(50) DEFAULT '0',
  current_score_b VARCHAR(50) DEFAULT '0',
  score_details JSONB DEFAULT '{}'::jsonb,
  winner_team_id INTEGER REFERENCES teams(id) ON DELETE SET NULL,
  round_name VARCHAR(50) DEFAULT 'Group Stage',
  last_score_update TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT check_different_teams CHECK (team_a_id != team_b_id)
);

-- 8. Results Table
CREATE TABLE IF NOT EXISTS results (
  id SERIAL PRIMARY KEY,
  match_id INTEGER UNIQUE REFERENCES matches(id) ON DELETE CASCADE,
  final_score_a VARCHAR(50) NOT NULL,
  final_score_b VARCHAR(50) NOT NULL,
  winner_team_id INTEGER REFERENCES teams(id) ON DELETE SET NULL,
  is_draw BOOLEAN DEFAULT FALSE,
  submitted_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  approved_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  approval_status VARCHAR(20) DEFAULT 'PENDING' CHECK (approval_status IN ('PENDING', 'APPROVED', 'REJECTED')),
  remarks TEXT,
  submitted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  reviewed_at TIMESTAMP WITH TIME ZONE
);

-- 9. Leaderboard Rules Table
CREATE TABLE IF NOT EXISTS leaderboard_rules (
  id SERIAL PRIMARY KEY,
  rule_name VARCHAR(100) NOT NULL,
  win_points INTEGER DEFAULT 3,
  draw_points INTEGER DEFAULT 1,
  loss_points INTEGER DEFAULT 0,
  gold_points INTEGER DEFAULT 10,
  silver_points INTEGER DEFAULT 7,
  bronze_points INTEGER DEFAULT 5,
  tie_breaker_order VARCHAR(100) DEFAULT 'points,gold_medals,wins',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 10. Timeline Events Table
CREATE TABLE IF NOT EXISTS timeline_events (
  id SERIAL PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  description TEXT,
  venue_id INTEGER REFERENCES venues(id) ON DELETE SET NULL,
  sport_id INTEGER REFERENCES sports(id) ON DELETE SET NULL,
  event_category VARCHAR(50) DEFAULT 'Match',
  start_time TIMESTAMP WITH TIME ZONE NOT NULL,
  end_time TIMESTAMP WITH TIME ZONE,
  status VARCHAR(20) DEFAULT 'SCHEDULED' CHECK (status IN ('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'DELAYED')),
  is_published BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 11. Accommodation Blocks Table
CREATE TABLE IF NOT EXISTS accommodation_blocks (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,
  venue_id INTEGER REFERENCES venues(id) ON DELETE SET NULL,
  gender VARCHAR(20) DEFAULT 'All',
  capacity INTEGER DEFAULT 250,
  allocated INTEGER DEFAULT 0,
  check_in_time VARCHAR(50) DEFAULT '08:00 AM - 08:00 PM',
  check_out_time VARCHAR(50) DEFAULT '11:00 AM',
  amenities JSONB DEFAULT '[]'::jsonb,
  instructions TEXT,
  contact_person VARCHAR(100),
  contact_phone VARCHAR(50),
  is_published BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 12. Accommodation Steps Table (Walkthrough)
CREATE TABLE IF NOT EXISTS accommodation_steps (
  id SERIAL PRIMARY KEY,
  step_number INTEGER UNIQUE NOT NULL,
  title VARCHAR(150) NOT NULL,
  description TEXT NOT NULL,
  start_facility_id INTEGER REFERENCES venues(id) ON DELETE SET NULL,
  destination_facility_id INTEGER REFERENCES venues(id) ON DELETE SET NULL,
  distance_meters INTEGER DEFAULT 100,
  estimated_minutes INTEGER DEFAULT 2,
  landmarks TEXT,
  image_url TEXT,
  is_published BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 13. Announcements Table
CREATE TABLE IF NOT EXISTS announcements (
  id SERIAL PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  content TEXT NOT NULL,
  category VARCHAR(50) DEFAULT 'General',
  priority VARCHAR(20) DEFAULT 'NORMAL' CHECK (priority IN ('LOW', 'NORMAL', 'HIGH', 'URGENT')),
  venue_id INTEGER REFERENCES venues(id) ON DELETE SET NULL,
  sport_id INTEGER REFERENCES sports(id) ON DELETE SET NULL,
  match_id INTEGER REFERENCES matches(id) ON DELETE SET NULL,
  is_published BOOLEAN DEFAULT TRUE,
  publish_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expiry_date TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 14. Audit Logs Table
CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(100) NOT NULL,
  entity VARCHAR(50) NOT NULL,
  entity_id INTEGER,
  details JSONB,
  ip_address VARCHAR(50),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Helpful Indexes
CREATE INDEX IF NOT EXISTS idx_matches_status ON matches(status);
CREATE INDEX IF NOT EXISTS idx_matches_sport ON matches(sport_id);
CREATE INDEX IF NOT EXISTS idx_matches_venue ON matches(venue_id);
CREATE INDEX IF NOT EXISTS idx_teams_sport ON teams(sport_id);
CREATE INDEX IF NOT EXISTS idx_venues_type ON venues(type);
CREATE INDEX IF NOT EXISTS idx_announcements_published ON announcements(is_published, publish_date);
CREATE INDEX IF NOT EXISTS idx_timeline_start_time ON timeline_events(start_time);


-- Migration 002: Asmita Website Content & Admin Simplification
-- Supports the 7 Quick Modifiers: Site Text, Speakers, Sponsors, Schedule Slots, Team Members, Registration Cards, Info Cards

-- 1. Ensure 'admin' and 'public_visitor' roles exist
INSERT INTO roles (id, name, description) 
VALUES (1, 'admin', 'Administrator with full management access')
ON CONFLICT (id) DO UPDATE SET name = 'admin', description = 'Administrator with full management access';

INSERT INTO roles (id, name, description)
VALUES (8, 'public_visitor', 'Standard visitor access')
ON CONFLICT (id) DO UPDATE SET name = 'public_visitor', description = 'Standard visitor access';

-- Admin accounts are not created by this script. Use `npm run admin:create`.

-- 2. Site Content / Site Text Table
CREATE TABLE IF NOT EXISTS site_content (
  id SERIAL PRIMARY KEY,
  key VARCHAR(100) UNIQUE NOT NULL,
  section VARCHAR(50) NOT NULL,
  value TEXT NOT NULL,
  label VARCHAR(150),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Speakers Table
CREATE TABLE IF NOT EXISTS speakers (
  id SERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  role VARCHAR(150) NOT NULL,
  bio TEXT,
  image_url TEXT,
  topic VARCHAR(200),
  display_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Sponsors Table
CREATE TABLE IF NOT EXISTS sponsors (
  id SERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  category VARCHAR(100) NOT NULL, -- 'Title Sponsor', 'Associate Sponsor', 'Past Sponsor', etc.
  logo_url TEXT NOT NULL,
  website_url TEXT,
  display_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Schedule Slots Table
CREATE TABLE IF NOT EXISTS schedule_slots (
  id SERIAL PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  sport_category VARCHAR(100) NOT NULL,
  event_date VARCHAR(50) NOT NULL, -- e.g. "Day 1 - March 15"
  start_time VARCHAR(20) NOT NULL,
  end_time VARCHAR(20),
  venue VARCHAR(150) NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Team Members Table (Asmita Organizing Committee)
CREATE TABLE IF NOT EXISTS team_members (
  id SERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  role VARCHAR(150) NOT NULL, -- e.g. "Overall Coordinator", "Web Lead", "Sponsorship"
  image_url TEXT,
  phone VARCHAR(50),
  email VARCHAR(150),
  social_link TEXT,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. Registration Cards Table
CREATE TABLE IF NOT EXISTS registration_cards (
  id SERIAL PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  event_name VARCHAR(150) NOT NULL,
  team_size VARCHAR(50),
  fee VARCHAR(50),
  deadline VARCHAR(50),
  registration_url TEXT,
  description TEXT,
  is_open BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 8. Info Cards Table
CREATE TABLE IF NOT EXISTS info_cards (
  id SERIAL PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  category VARCHAR(100) NOT NULL,
  content TEXT NOT NULL,
  link_url TEXT,
  badge_text VARCHAR(50),
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_site_content_key ON site_content(key);
CREATE INDEX IF NOT EXISTS idx_speakers_order ON speakers(display_order);
CREATE INDEX IF NOT EXISTS idx_sponsors_category ON sponsors(category);
CREATE INDEX IF NOT EXISTS idx_schedule_slots_date ON schedule_slots(event_date);
CREATE INDEX IF NOT EXISTS idx_team_members_order ON team_members(display_order);


-- ========================================================
-- SECTION 2: SEED DATA INSERTION
-- ========================================================

-- --------------------------------------------------------
-- Table: roles (8 records)
-- --------------------------------------------------------
INSERT INTO roles (id, name, description) VALUES (1, 'admin', 'Administrator with full management access') ON CONFLICT DO NOTHING;
INSERT INTO roles (id, name, description) VALUES (2, 'sports_coordinator', 'Sports coordinator access') ON CONFLICT DO NOTHING;
INSERT INTO roles (id, name, description) VALUES (3, 'scorekeeper', 'Scorekeeper access') ON CONFLICT DO NOTHING;
INSERT INTO roles (id, name, description) VALUES (4, 'result_approver', 'Result approver access') ON CONFLICT DO NOTHING;
INSERT INTO roles (id, name, description) VALUES (5, 'registration_manager', 'Registration manager access') ON CONFLICT DO NOTHING;
INSERT INTO roles (id, name, description) VALUES (6, 'accommodation_manager', 'Accommodation manager access') ON CONFLICT DO NOTHING;
INSERT INTO roles (id, name, description) VALUES (7, 'auditor', 'Auditor access') ON CONFLICT DO NOTHING;
INSERT INTO roles (id, name, description) VALUES (8, 'public_visitor', 'Standard visitor access') ON CONFLICT DO NOTHING;
SELECT setval(pg_get_serial_sequence('roles', 'id'), coalesce(max(id), 1)) FROM roles;

-- --------------------------------------------------------
-- Table: users (7 records)
-- --------------------------------------------------------
INSERT INTO users (id, email, password_hash, full_name, phone, role_id, is_active) VALUES (1, 'osc@iiita.ac.in', '$2a$10$ocre4PCaalKTm2gkd239Mu2UKB0AREaUi.qKy9h0/MlqHlgB1wgfy', 'Sports Council (OSC IIITA)', '+91 93303 19099', 1, TRUE) ON CONFLICT DO NOTHING;
INSERT INTO users (id, email, password_hash, full_name, phone, role_id, is_active) VALUES (2, 'admin@asmita.fest', '$2a$10$RD7kBtllz7QNGa0g7gInDu39n97S5cdGY1SPrWETQrxTdJdrm0tSm', 'Asmita Super Admin', '+91 98765 43210', 1, TRUE) ON CONFLICT DO NOTHING;
INSERT INTO users (id, email, password_hash, full_name, phone, role_id, is_active) VALUES (3, 'sports@asmita.fest', '$2a$10$6276z/a3LvNsVTGtRhetVes9d7a5kvKaRC.M7Sbgczb8EDxx3HDFq', 'Rahul Verma (Sports Coordinator)', '+91 98765 43211', 2, TRUE) ON CONFLICT DO NOTHING;
INSERT INTO users (id, email, password_hash, full_name, phone, role_id, is_active) VALUES (4, 'scorekeeper@asmita.fest', '$2a$10$LIZDbvvALzvRDi9RmZvodeVXnTaOhHhOxaSPxASLMp93iRSZoSK4q', 'Anita Roy (Scorekeeper)', '+91 98765 43212', 3, TRUE) ON CONFLICT DO NOTHING;
INSERT INTO users (id, email, password_hash, full_name, phone, role_id, is_active) VALUES (5, 'approver@asmita.fest', '$2a$10$svopdoWQ2IogNNN/FU0XyeQDm2x6XkNf.nJ9vSNSMkuIsFv/T7ILm', 'Dr. S. K. Nair (Result Approver)', '+91 98765 43213', 4, TRUE) ON CONFLICT DO NOTHING;
INSERT INTO users (id, email, password_hash, full_name, phone, role_id, is_active) VALUES (6, 'accommodation@asmita.fest', '$2a$10$kIOQ8zQBH2sRdaJEfVo56uIXBmCqLBJuxBD0OIvFMSmAJh4QJr8PC', 'Pooja Hegde (Accommodations)', '+91 98765 43214', 6, TRUE) ON CONFLICT DO NOTHING;
INSERT INTO users (id, email, password_hash, full_name, phone, role_id, is_active) VALUES (7, 'auditor@asmita.fest', '$2a$10$K6P10gfhOHnuX.gakb9zT.KZXNtX073kT9ywFJTl3mhbJ9g.l8pvy', 'Vikram Joshi (Auditor)', '+91 98765 43215', 7, TRUE) ON CONFLICT DO NOTHING;
SELECT setval(pg_get_serial_sequence('users', 'id'), coalesce(max(id), 1)) FROM users;

-- --------------------------------------------------------
-- Table: sports (5 records)
-- --------------------------------------------------------
INSERT INTO sports (id, name, element, description, rules_summary, min_players_per_team, max_players_per_team, scoring_type, icon, image_url) VALUES (1, 'Basketball', 'fire', 'High-intensity 5v5 court basketball tournament under the Fire Element banner.', '4 quarters of 10 minutes each. Shot clock 24 seconds.', 5, 12, 'points', 'Flame', 'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=800&q=80') ON CONFLICT DO NOTHING;
INSERT INTO sports (id, name, element, description, rules_summary, min_players_per_team, max_players_per_team, scoring_type, icon, image_url) VALUES (2, 'Football', 'earth', 'The ultimate turf showdown. 11v11 football embodying the steadfast Earth Element.', '2 halves of 45 minutes. Standard FIFA rules apply with 3 points for a win.', 11, 18, 'goals', 'Shield', 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=800&q=80') ON CONFLICT DO NOTHING;
INSERT INTO sports (id, name, element, description, rules_summary, min_players_per_team, max_players_per_team, scoring_type, icon, image_url) VALUES (3, 'Swimming', 'water', 'Aquatic supremacy: Freestyle, Butterfly, Breaststroke, and Relay races.', 'Olympic 50m pool regulations. Electronic touch-pad timing.', 1, 8, 'timing', 'Waves', 'https://images.unsplash.com/photo-1530549387789-4c1017266635?auto=format&fit=crop&w=800&q=80') ON CONFLICT DO NOTHING;
INSERT INTO sports (id, name, element, description, rules_summary, min_players_per_team, max_players_per_team, scoring_type, icon, image_url) VALUES (4, 'Badminton', 'air', 'Lightning-fast rallies and aerial agility under the Air Element.', 'Best of 3 sets to 21 points. Rally point scoring system.', 1, 4, 'sets', 'Wind', 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=800&q=80') ON CONFLICT DO NOTHING;
INSERT INTO sports (id, name, element, description, rules_summary, min_players_per_team, max_players_per_team, scoring_type, icon, image_url) VALUES (5, 'Athletics', 'ether', 'Track and field sprints, hurdles, high jump, and relays representing boundless Space/Ether.', 'Standard World Athletics event metrics. Photo finish precision.', 1, 15, 'points', 'Sparkles', 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=800&q=80') ON CONFLICT DO NOTHING;
SELECT setval(pg_get_serial_sequence('sports', 'id'), coalesce(max(id), 1)) FROM sports;

-- --------------------------------------------------------
-- Table: venues (13 records)
-- --------------------------------------------------------
INSERT INTO venues (id, name, type, element, sport_id, description, directions_from_entrance, latitude, longitude, image_url, status, is_active) VALUES (1, 'Fire Arena', 'sports_venue', 'fire', 1, 'Indoor wooden court facility with 1200 capacity seating and electronic scoreboards.', 'From Main Entrance, walk straight 120m, take the first right past the central fountain.', 28.545, 77.1925, 'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=800&q=80', 'active', TRUE) ON CONFLICT DO NOTHING;
INSERT INTO venues (id, name, type, element, sport_id, description, directions_from_entrance, latitude, longitude, image_url, status, is_active) VALUES (2, 'Earth Ground', 'sports_venue', 'earth', 2, 'FIFA regulation grass football stadium with floodlights and spectator bleachers.', 'From Main Entrance, take the North boulevard straight for 250m.', 28.547, 77.195, 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=800&q=80', 'active', TRUE) ON CONFLICT DO NOTHING;
INSERT INTO venues (id, name, type, element, sport_id, description, directions_from_entrance, latitude, longitude, image_url, status, is_active) VALUES (3, 'Water Court', 'sports_venue', 'water', 3, 'Olympic-size 50m temperature-controlled 8-lane competition swimming pool.', 'From Main Entrance, proceed 100m East, adjacent to the Medical Centre.', 28.5435, 77.194, 'https://images.unsplash.com/photo-1530549387789-4c1017266635?auto=format&fit=crop&w=800&q=80', 'active', TRUE) ON CONFLICT DO NOTHING;
INSERT INTO venues (id, name, type, element, sport_id, description, directions_from_entrance, latitude, longitude, image_url, status, is_active) VALUES (4, 'Air Arena', 'sports_venue', 'air', 4, 'Multi-court air-conditioned indoor complex dedicated to Badminton and Volleyball.', 'From Main Entrance, take the West pathway past Block A for 150m.', 28.546, 77.1905, 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=800&q=80', 'active', TRUE) ON CONFLICT DO NOTHING;
INSERT INTO venues (id, name, type, element, sport_id, description, directions_from_entrance, latitude, longitude, image_url, status, is_active) VALUES (5, 'Ether Stadium', 'sports_venue', 'ether', 5, 'Synthetic 400m 8-lane running track with grandstand and central field arena.', 'From Main Entrance, follow North-West promenade to the outer ring (350m).', 28.5485, 77.1915, 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=800&q=80', 'active', TRUE) ON CONFLICT DO NOTHING;
INSERT INTO venues (id, name, type, element, sport_id, description, directions_from_entrance, latitude, longitude, image_url, status, is_active) VALUES (6, 'Main Entrance', 'facility', NULL, NULL, 'Grand Campus Gate & Welcome Point. All participants arrive and begin walkthrough here.', 'Starting benchmark at the campus boundary road.', 28.542, 77.191, 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=800&q=80', 'active', TRUE) ON CONFLICT DO NOTHING;
INSERT INTO venues (id, name, type, element, sport_id, description, directions_from_entrance, latitude, longitude, image_url, status, is_active) VALUES (7, 'Registration Desk', 'facility', NULL, NULL, 'Fest credentials, biometric badge pickup, and delegation check-in counter.', 'Located 40m straight inside the Main Entrance under the reception canopy.', 28.5428, 77.1918, 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=800&q=80', 'active', TRUE) ON CONFLICT DO NOTHING;
INSERT INTO venues (id, name, type, element, sport_id, description, directions_from_entrance, latitude, longitude, image_url, status, is_active) VALUES (8, 'Accommodation Block A', 'facility', NULL, NULL, 'North Hostel Wing providing demo participant lodging with 250 beds and Wi-Fi.', 'From Registration Desk, head Northwest along Maple walkway for 180m.', 28.544, 77.189, 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80', 'active', TRUE) ON CONFLICT DO NOTHING;
INSERT INTO venues (id, name, type, element, sport_id, description, directions_from_entrance, latitude, longitude, image_url, status, is_active) VALUES (9, 'Accommodation Block B', 'facility', NULL, NULL, 'South Hostel Wing providing demo participant lodging with 250 beds and study lounge.', 'From Block A, cross the West garden path (50m South).', 28.5445, 77.188, 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80', 'active', TRUE) ON CONFLICT DO NOTHING;
INSERT INTO venues (id, name, type, element, sport_id, description, directions_from_entrance, latitude, longitude, image_url, status, is_active) VALUES (10, 'Food Court', 'facility', NULL, NULL, 'Multi-cuisine athlete dining hall serving nutritious meals, snacks, and electrolyte stations.', 'Take the central concourse 180m northeast from Main Entrance.', 28.5455, 77.1935, 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80', 'active', TRUE) ON CONFLICT DO NOTHING;
INSERT INTO venues (id, name, type, element, sport_id, description, directions_from_entrance, latitude, longitude, image_url, status, is_active) VALUES (11, 'Medical Centre', 'facility', NULL, NULL, '24/7 sports physiotherapists, paramedics, first-aid response, and emergency ambulance bay.', 'Located 90m East of the Main Entrance, beside Water Court.', 28.543, 77.193, 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=800&q=80', 'active', TRUE) ON CONFLICT DO NOTHING;
INSERT INTO venues (id, name, type, element, sport_id, description, directions_from_entrance, latitude, longitude, image_url, status, is_active) VALUES (12, 'Help Desk', 'facility', NULL, NULL, 'Central inquiry kiosk for lost and found, transport queries, and general fest guidance.', 'Directly adjacent to the Registration Desk in the Welcome Plaza.', 28.5425, 77.192, 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80', 'active', TRUE) ON CONFLICT DO NOTHING;
INSERT INTO venues (id, name, type, element, sport_id, description, directions_from_entrance, latitude, longitude, image_url, status, is_active) VALUES (13, 'Main Auditorium', 'facility', NULL, NULL, 'Opening and closing ceremony hall, captain briefings, and cultural award nights.', 'Follow the East avenue 220m past the food court.', 28.5465, 77.1945, 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=800&q=80', 'active', TRUE) ON CONFLICT DO NOTHING;
SELECT setval(pg_get_serial_sequence('venues', 'id'), coalesce(max(id), 1)) FROM venues;

-- --------------------------------------------------------
-- Table: teams (20 records)
-- --------------------------------------------------------
INSERT INTO teams (id, name, short_code, sport_id, college_name, captain_name, captain_contact, logo_url, matches_played, wins, losses, draws, points, gold_medals, silver_medals, bronze_medals) VALUES (1, 'Ignis Blazers', 'IGN', 1, 'National Tech Institute', 'Aditya Rao', 'aditya.r@demo.edu', '🔥', 3, 2, 1, 0, 6, 0, 0, 0) ON CONFLICT DO NOTHING;
INSERT INTO teams (id, name, short_code, sport_id, college_name, captain_name, captain_contact, logo_url, matches_played, wins, losses, draws, points, gold_medals, silver_medals, bronze_medals) VALUES (2, 'Vulcan Hawks', 'VLK', 1, 'Imperial College of Engg', 'Karan Shah', 'karan.s@demo.edu', '🦅', 3, 3, 0, 0, 9, 1, 0, 0) ON CONFLICT DO NOTHING;
INSERT INTO teams (id, name, short_code, sport_id, college_name, captain_name, captain_contact, logo_url, matches_played, wins, losses, draws, points, gold_medals, silver_medals, bronze_medals) VALUES (3, 'Pyro Kings', 'PYR', 1, 'St. Xavier Institute', 'Rohan Mehra', 'rohan.m@demo.edu', '👑', 2, 0, 2, 0, 0, 0, 0, 0) ON CONFLICT DO NOTHING;
INSERT INTO teams (id, name, short_code, sport_id, college_name, captain_name, captain_contact, logo_url, matches_played, wins, losses, draws, points, gold_medals, silver_medals, bronze_medals) VALUES (4, 'Sol Strikers', 'SOL', 1, 'Apex University', 'Dev Malik', 'dev.m@demo.edu', '☀️', 2, 1, 1, 0, 3, 0, 1, 0) ON CONFLICT DO NOTHING;
INSERT INTO teams (id, name, short_code, sport_id, college_name, captain_name, captain_contact, logo_url, matches_played, wins, losses, draws, points, gold_medals, silver_medals, bronze_medals) VALUES (5, 'Terra Titans', 'TER', 2, 'National Tech Institute', 'Vikrant Roy', 'vikrant.r@demo.edu', '🛡️', 3, 2, 0, 1, 7, 1, 0, 0) ON CONFLICT DO NOTHING;
INSERT INTO teams (id, name, short_code, sport_id, college_name, captain_name, captain_contact, logo_url, matches_played, wins, losses, draws, points, gold_medals, silver_medals, bronze_medals) VALUES (6, 'Gaia Warriors', 'GAI', 2, 'Apex University', 'Samar Patel', 'samar.p@demo.edu', '🌱', 3, 1, 1, 1, 4, 0, 1, 0) ON CONFLICT DO NOTHING;
INSERT INTO teams (id, name, short_code, sport_id, college_name, captain_name, captain_contact, logo_url, matches_played, wins, losses, draws, points, gold_medals, silver_medals, bronze_medals) VALUES (7, 'Stone United', 'STN', 2, 'Imperial College of Engg', 'Tariq Khan', 'tariq.k@demo.edu', '⛰️', 2, 1, 1, 0, 3, 0, 0, 1) ON CONFLICT DO NOTHING;
INSERT INTO teams (id, name, short_code, sport_id, college_name, captain_name, captain_contact, logo_url, matches_played, wins, losses, draws, points, gold_medals, silver_medals, bronze_medals) VALUES (8, 'Boulder FC', 'BLD', 2, 'St. Xavier Institute', 'Manish Das', 'manish.d@demo.edu', '🪨', 2, 0, 2, 0, 0, 0, 0, 0) ON CONFLICT DO NOTHING;
INSERT INTO teams (id, name, short_code, sport_id, college_name, captain_name, captain_contact, logo_url, matches_played, wins, losses, draws, points, gold_medals, silver_medals, bronze_medals) VALUES (9, 'Aqua Mariners', 'AQU', 3, 'National Tech Institute', 'Nikhil Sen', 'nikhil.s@demo.edu', '🌊', 2, 2, 0, 0, 6, 2, 0, 0) ON CONFLICT DO NOTHING;
INSERT INTO teams (id, name, short_code, sport_id, college_name, captain_name, captain_contact, logo_url, matches_played, wins, losses, draws, points, gold_medals, silver_medals, bronze_medals) VALUES (10, 'Ocean Wave', 'OCN', 3, 'Imperial College of Engg', 'Arjun Nair', 'arjun.n@demo.edu', '💧', 2, 1, 1, 0, 3, 0, 2, 0) ON CONFLICT DO NOTHING;
INSERT INTO teams (id, name, short_code, sport_id, college_name, captain_name, captain_contact, logo_url, matches_played, wins, losses, draws, points, gold_medals, silver_medals, bronze_medals) VALUES (11, 'Hydro Rapids', 'HYD', 3, 'Apex University', 'Kavita Iyer', 'kavita.i@demo.edu', '⚡', 2, 1, 1, 0, 3, 0, 0, 1) ON CONFLICT DO NOTHING;
INSERT INTO teams (id, name, short_code, sport_id, college_name, captain_name, captain_contact, logo_url, matches_played, wins, losses, draws, points, gold_medals, silver_medals, bronze_medals) VALUES (12, 'Coral Surge', 'CRL', 3, 'St. Xavier Institute', 'Sanya Gupta', 'sanya.g@demo.edu', '🪸', 2, 0, 2, 0, 0, 0, 0, 1) ON CONFLICT DO NOTHING;
INSERT INTO teams (id, name, short_code, sport_id, college_name, captain_name, captain_contact, logo_url, matches_played, wins, losses, draws, points, gold_medals, silver_medals, bronze_medals) VALUES (13, 'Zephyr Strikers', 'ZEP', 4, 'Imperial College of Engg', 'Pooja Bhat', 'pooja.b@demo.edu', '🏸', 2, 2, 0, 0, 6, 1, 0, 0) ON CONFLICT DO NOTHING;
INSERT INTO teams (id, name, short_code, sport_id, college_name, captain_name, captain_contact, logo_url, matches_played, wins, losses, draws, points, gold_medals, silver_medals, bronze_medals) VALUES (14, 'Aero Falcons', 'AER', 4, 'National Tech Institute', 'Sneha Jain', 'sneha.j@demo.edu', '🌪️', 2, 1, 1, 0, 3, 0, 1, 0) ON CONFLICT DO NOTHING;
INSERT INTO teams (id, name, short_code, sport_id, college_name, captain_name, captain_contact, logo_url, matches_played, wins, losses, draws, points, gold_medals, silver_medals, bronze_medals) VALUES (15, 'Mist Shuttlers', 'MST', 4, 'Apex University', 'Farhan Ali', 'farhan.a@demo.edu', '🌫️', 2, 1, 1, 0, 3, 0, 0, 1) ON CONFLICT DO NOTHING;
INSERT INTO teams (id, name, short_code, sport_id, college_name, captain_name, captain_contact, logo_url, matches_played, wins, losses, draws, points, gold_medals, silver_medals, bronze_medals) VALUES (16, 'Gale Aces', 'GAL', 4, 'St. Xavier Institute', 'Aakash Roy', 'aakash.r@demo.edu', '💨', 2, 0, 2, 0, 0, 0, 0, 0) ON CONFLICT DO NOTHING;
INSERT INTO teams (id, name, short_code, sport_id, college_name, captain_name, captain_contact, logo_url, matches_played, wins, losses, draws, points, gold_medals, silver_medals, bronze_medals) VALUES (17, 'Aether Comets', 'AET', 5, 'National Tech Institute', 'Pranav Joshi', 'pranav.j@demo.edu', '☄️', 3, 2, 1, 0, 6, 2, 1, 0) ON CONFLICT DO NOTHING;
INSERT INTO teams (id, name, short_code, sport_id, college_name, captain_name, captain_contact, logo_url, matches_played, wins, losses, draws, points, gold_medals, silver_medals, bronze_medals) VALUES (18, 'Astral Sprinters', 'AST', 5, 'Imperial College of Engg', 'Harish R', 'harish.r@demo.edu', '✨', 3, 2, 1, 0, 6, 1, 1, 1) ON CONFLICT DO NOTHING;
INSERT INTO teams (id, name, short_code, sport_id, college_name, captain_name, captain_contact, logo_url, matches_played, wins, losses, draws, points, gold_medals, silver_medals, bronze_medals) VALUES (19, 'Cosmos Flyers', 'CSM', 5, 'Apex University', 'Meera Menon', 'meera.m@demo.edu', '🌌', 2, 1, 1, 0, 3, 0, 1, 1) ON CONFLICT DO NOTHING;
INSERT INTO teams (id, name, short_code, sport_id, college_name, captain_name, captain_contact, logo_url, matches_played, wins, losses, draws, points, gold_medals, silver_medals, bronze_medals) VALUES (20, 'Stellar Racers', 'STL', 5, 'St. Xavier Institute', 'Anand K', 'anand.k@demo.edu', '⭐', 2, 0, 2, 0, 0, 0, 0, 1) ON CONFLICT DO NOTHING;
SELECT setval(pg_get_serial_sequence('teams', 'id'), coalesce(max(id), 1)) FROM teams;

-- --------------------------------------------------------
-- Table: matches (6 records)
-- --------------------------------------------------------
INSERT INTO matches (id, sport_id, team_a_id, team_b_id, venue_id, scheduled_start, scheduled_end, status, current_score_a, current_score_b, score_details, winner_team_id, round_name, last_score_update) VALUES (1, 1, 1, 2, 1, '2026-10-28T19:58:52.782Z', '2026-10-28T21:58:52.782Z', 'LIVE', '68', '72', '{"quarter":"Q4","timeRemaining":"02:45","foulsA":4,"foulsB":3,"quarterScores":{"Q1":"18-20","Q2":"16-18","Q3":"22-19","Q4":"12-15"}}'::jsonb, NULL, 'Finals (Demo)', '2026-10-28T20:58:52.784Z') ON CONFLICT DO NOTHING;
INSERT INTO matches (id, sport_id, team_a_id, team_b_id, venue_id, scheduled_start, scheduled_end, status, current_score_a, current_score_b, score_details, winner_team_id, round_name, last_score_update) VALUES (2, 2, 5, 6, 2, '2026-10-28T19:58:52.782Z', '2026-10-28T21:58:52.782Z', 'LIVE', '1', '1', '{"half":"2nd Half","minute":"78''","yellowCardsA":1,"yellowCardsB":2,"scorers":["Terra: Roy 34''","Gaia: Patel 58''"]}'::jsonb, NULL, 'Semi-Final 1 (Demo)', '2026-10-28T20:58:52.784Z') ON CONFLICT DO NOTHING;
INSERT INTO matches (id, sport_id, team_a_id, team_b_id, venue_id, scheduled_start, scheduled_end, status, current_score_a, current_score_b, score_details, winner_team_id, round_name, last_score_update) VALUES (3, 4, 13, 14, 4, '2026-10-27T20:58:52.782Z', '2026-10-28T19:58:52.782Z', 'COMPLETED', '2', '1', '{"sets":["21-18","19-21","21-15"],"durationMinutes":52}'::jsonb, 13, 'Quarter-Final 2 (Demo)', '2026-10-27T20:58:52.782Z') ON CONFLICT DO NOTHING;
INSERT INTO matches (id, sport_id, team_a_id, team_b_id, venue_id, scheduled_start, scheduled_end, status, current_score_a, current_score_b, score_details, winner_team_id, round_name, last_score_update) VALUES (4, 3, 9, 10, 3, '2026-10-27T20:58:52.782Z', '2026-10-28T19:58:52.782Z', 'COMPLETED', '3:42.15', '3:45.80', '{"event":"4x100m Medley Relay","gold":"Aqua Mariners","silver":"Ocean Wave"}'::jsonb, 9, 'Medley Relay Final (Demo)', '2026-10-27T20:58:52.782Z') ON CONFLICT DO NOTHING;
INSERT INTO matches (id, sport_id, team_a_id, team_b_id, venue_id, scheduled_start, scheduled_end, status, current_score_a, current_score_b, score_details, winner_team_id, round_name, last_score_update) VALUES (5, 5, 17, 18, 5, '2026-10-29T20:58:52.782Z', '2026-10-29T21:58:52.782Z', 'UPCOMING', '0', '0', '{"trackEvent":"400m Sprint Finals","heatsCompleted":true}'::jsonb, NULL, 'Grand Championship Track Meet (Demo)', '2026-10-28T20:58:52.782Z') ON CONFLICT DO NOTHING;
INSERT INTO matches (id, sport_id, team_a_id, team_b_id, venue_id, scheduled_start, scheduled_end, status, current_score_a, current_score_b, score_details, winner_team_id, round_name, last_score_update) VALUES (6, 1, 3, 4, 1, '2026-10-29T20:58:52.782Z', '2026-10-29T22:58:52.782Z', 'UPCOMING', '0', '0', '{}'::jsonb, NULL, 'Bronze Medal Match (Demo)', '2026-10-28T20:58:52.782Z') ON CONFLICT DO NOTHING;
SELECT setval(pg_get_serial_sequence('matches', 'id'), coalesce(max(id), 1)) FROM matches;

-- --------------------------------------------------------
-- Table: results (2 records)
-- --------------------------------------------------------
INSERT INTO results (id, match_id, final_score_a, final_score_b, winner_team_id, is_draw, submitted_by, approved_by, approval_status, remarks, submitted_at, reviewed_at) VALUES (1, 3, '2', '1', 13, FALSE, 3, 4, 'APPROVED', 'Thrilling 3-setter. Officially verified by chief umpire.', '2026-10-27T20:58:52.782Z', '2026-10-27T20:58:52.782Z') ON CONFLICT DO NOTHING;
INSERT INTO results (id, match_id, final_score_a, final_score_b, winner_team_id, is_draw, submitted_by, approved_by, approval_status, remarks, submitted_at, reviewed_at) VALUES (2, 4, '3:42.15', '3:45.80', 9, FALSE, 3, NULL, 'PENDING', 'Touchpad timing logs submitted. Awaiting result committee signoff.', '2026-10-28T19:58:52.782Z', NULL) ON CONFLICT DO NOTHING;
SELECT setval(pg_get_serial_sequence('results', 'id'), coalesce(max(id), 1)) FROM results;

-- --------------------------------------------------------
-- Table: leaderboard_rules (1 records)
-- --------------------------------------------------------
INSERT INTO leaderboard_rules (id, rule_name, win_points, draw_points, loss_points, gold_points, silver_points, bronze_points, tie_breaker_order, is_active) VALUES (1, 'Asmita 2026 Official Tournament Rule', 3, 1, 0, 10, 7, 5, 'points,gold_medals,wins', TRUE) ON CONFLICT DO NOTHING;
SELECT setval(pg_get_serial_sequence('leaderboard_rules', 'id'), coalesce(max(id), 1)) FROM leaderboard_rules;

-- --------------------------------------------------------
-- Table: timeline_events (5 records)
-- --------------------------------------------------------
INSERT INTO timeline_events (id, title, description, venue_id, sport_id, event_category, start_time, end_time, status, is_published) VALUES (1, 'Asmita 2026 Grand Opening Ceremony & Torch Relay', 'Lighting of the Five Element Flame with all team contingents marching in Ether Stadium.', 5, NULL, 'Ceremony', '2026-10-27T20:58:52.782Z', '2026-10-28T19:58:52.782Z', 'COMPLETED', TRUE) ON CONFLICT DO NOTHING;
INSERT INTO timeline_events (id, title, description, venue_id, sport_id, event_category, start_time, end_time, status, is_published) VALUES (2, 'Basketball Championship Final (Fire Arena)', 'High-octane showdown between Ignis Blazers and Vulcan Hawks.', 1, 1, 'Match', '2026-10-28T19:58:52.782Z', '2026-10-28T21:58:52.782Z', 'IN_PROGRESS', TRUE) ON CONFLICT DO NOTHING;
INSERT INTO timeline_events (id, title, description, venue_id, sport_id, event_category, start_time, end_time, status, is_published) VALUES (3, 'Football Semi-Final 1 (Earth Ground)', 'Terra Titans clash with Gaia Warriors on the grass turf.', 2, 2, 'Match', '2026-10-28T19:58:52.782Z', '2026-10-28T21:58:52.782Z', 'IN_PROGRESS', TRUE) ON CONFLICT DO NOTHING;
INSERT INTO timeline_events (id, title, description, venue_id, sport_id, event_category, start_time, end_time, status, is_published) VALUES (4, 'Athletics 400m Track Grand Sprint (Ether Stadium)', 'Championship final sprints with photo finish precision.', 5, 5, 'Match', '2026-10-29T20:58:52.782Z', '2026-10-29T21:58:52.782Z', 'SCHEDULED', TRUE) ON CONFLICT DO NOTHING;
INSERT INTO timeline_events (id, title, description, venue_id, sport_id, event_category, start_time, end_time, status, is_published) VALUES (5, 'Closing Ceremony & Trophy Presentation', 'Awarding the Asmita 2026 Overall Championship Shield.', 13, NULL, 'Ceremony', '2026-10-30T20:58:52.782Z', '2026-10-30T22:58:52.782Z', 'SCHEDULED', TRUE) ON CONFLICT DO NOTHING;
SELECT setval(pg_get_serial_sequence('timeline_events', 'id'), coalesce(max(id), 1)) FROM timeline_events;

-- --------------------------------------------------------
-- Table: accommodation_blocks (2 records)
-- --------------------------------------------------------
INSERT INTO accommodation_blocks (id, name, venue_id, gender, capacity, allocated, check_in_time, check_out_time, amenities, instructions, contact_person, contact_phone, is_published) VALUES (1, 'Accommodation Block A - North Wing', 8, 'Boys', 250, 185, '08:00 AM - 08:00 PM', '11:00 AM', '["High-speed Wi-Fi","24x7 Hot Water","Filtered Drinking Water","Locker & Wardrobe","Physiotherapy Room","Emergency First Aid"]'::jsonb, 'Please present your team registration QR pass at the entrance counter. Demo room keys are dispensed upon badge scan.', 'Mr. Arvind Saxena (Hostel Warden)', '+91 98765 00001 (Demo Number)', TRUE) ON CONFLICT DO NOTHING;
INSERT INTO accommodation_blocks (id, name, venue_id, gender, capacity, allocated, check_in_time, check_out_time, amenities, instructions, contact_person, contact_phone, is_published) VALUES (2, 'Accommodation Block B - South Wing', 9, 'Girls', 250, 160, '08:00 AM - 08:00 PM', '11:00 AM', '["High-speed Wi-Fi","24x7 Security & CCTV","Hot Water","Filtered Drinking Water","Recreation Lounge","Doctor-on-call"]'::jsonb, 'Luggage drop facility available at the ground floor lobby. Curfew for participants is 10:30 PM.', 'Dr. Sunita Sharma (Hostel Warden)', '+91 98765 00002 (Demo Number)', TRUE) ON CONFLICT DO NOTHING;
SELECT setval(pg_get_serial_sequence('accommodation_blocks', 'id'), coalesce(max(id), 1)) FROM accommodation_blocks;

-- --------------------------------------------------------
-- Table: accommodation_steps (7 records)
-- --------------------------------------------------------
INSERT INTO accommodation_steps (id, step_number, title, description, start_facility_id, destination_facility_id, distance_meters, estimated_minutes, landmarks, image_url, is_published) VALUES (1, 1, 'Start at the Main Entrance', 'Welcome to the Asmita 2026 Demo Campus! Arrive through the main campus arches. Security volunteers are stationed here to guide arriving teams and vehicles.', 6, 6, 0, 0, 'Welcome Banner Arch, Security Checkpoint, Parking Bay', 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=800&q=80', TRUE) ON CONFLICT DO NOTHING;
INSERT INTO accommodation_steps (id, step_number, title, description, start_facility_id, destination_facility_id, distance_meters, estimated_minutes, landmarks, image_url, is_published) VALUES (2, 2, 'Find the Registration Desk', 'Proceed 40 meters straight into the Welcome Plaza. Present your institutional letter and collect your official Asmita 2026 credential badges, wristbands, and fest kits.', 6, 7, 40, 1, 'Central Plaza Fountain, Glass Registration Canopy', 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=800&q=80', TRUE) ON CONFLICT DO NOTHING;
INSERT INTO accommodation_steps (id, step_number, title, description, start_facility_id, destination_facility_id, distance_meters, estimated_minutes, landmarks, image_url, is_published) VALUES (3, 3, 'Follow the Campus Path', 'Take the scenic pedestrian avenue towards the residential zone. Clear Asmita 2026 wayfinding signage marks the route with color-coded directional banners.', 7, 8, 150, 3, 'Maple Tree Avenue, Cycle Track, Information Kiosk', 'https://images.unsplash.com/photo-1519452635265-7b1fbfd1e4e0?auto=format&fit=crop&w=800&q=80', TRUE) ON CONFLICT DO NOTHING;
INSERT INTO accommodation_steps (id, step_number, title, description, start_facility_id, destination_facility_id, distance_meters, estimated_minutes, landmarks, image_url, is_published) VALUES (4, 4, 'Reach Accommodation Block A or B', 'Arrive at the residential quadrangle. Block A (North) accommodates male contingents and Block B (South) accommodates female contingents and official chaperones.', 8, 9, 50, 1, 'Residential Courtyard, Badminton Practice Court', 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80', TRUE) ON CONFLICT DO NOTHING;
INSERT INTO accommodation_steps (id, step_number, title, description, start_facility_id, destination_facility_id, distance_meters, estimated_minutes, landmarks, image_url, is_published) VALUES (5, 5, 'Complete Demo Check-in', 'Check in at the hostel reception desk. Verify your biometric ID, sign the demo room register, and collect your access card and linen package.', 8, 8, 10, 2, 'Hostel Reception Counter, Keycard Dispenser', 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80', TRUE) ON CONFLICT DO NOTHING;
INSERT INTO accommodation_steps (id, step_number, title, description, start_facility_id, destination_facility_id, distance_meters, estimated_minutes, landmarks, image_url, is_published) VALUES (6, 6, 'Find Your Room', 'Use the elevator or staircase to your allocated floor. Floors are clearly divided into team wings with luggage storage areas and quiet study/briefing zones.', 8, 8, 25, 2, 'Elevator Lobby, Wing Signage, Common Room', 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80', TRUE) ON CONFLICT DO NOTHING;
INSERT INTO accommodation_steps (id, step_number, title, description, start_facility_id, destination_facility_id, distance_meters, estimated_minutes, landmarks, image_url, is_published) VALUES (7, 7, 'Explore Nearby Facilities', 'Familiarize yourself with campus amenities: Food Court (150m East), Medical Centre (100m South), and Help Desk (Welcome Plaza). You are now ready for the arena!', 8, 10, 180, 4, 'Food Court Concourse, 24x7 Ambulance Bay, Gym', 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80', TRUE) ON CONFLICT DO NOTHING;
SELECT setval(pg_get_serial_sequence('accommodation_steps', 'id'), coalesce(max(id), 1)) FROM accommodation_steps;

-- --------------------------------------------------------
-- Table: announcements (3 records)
-- --------------------------------------------------------
INSERT INTO announcements (id, title, content, category, priority, venue_id, sport_id, match_id, is_published, publish_date, expiry_date) VALUES (1, 'Welcome to Asmita 2026 — Annual Sports Fest of IIIT Allahabad', 'We welcome all 20 collegiate delegations to our demo campus. Please review your schedules and ensure captains attend the mandatory briefing at the Main Auditorium at 5:00 PM.', 'General', 'HIGH', 13, NULL, NULL, TRUE, '2026-10-27T20:58:52.782Z', NULL) ON CONFLICT DO NOTHING;
INSERT INTO announcements (id, title, content, category, priority, venue_id, sport_id, match_id, is_published, publish_date, expiry_date) VALUES (2, 'Weather Update: Clear Skies Forecasted for Track & Field Events', 'The meteorological department confirms ideal dry conditions for tomorrow''s 400m sprint championships at Ether Stadium. Hydration points have been doubled.', 'Weather', 'NORMAL', 5, 5, 5, TRUE, '2026-10-28T20:58:52.782Z', NULL) ON CONFLICT DO NOTHING;
INSERT INTO announcements (id, title, content, category, priority, venue_id, sport_id, match_id, is_published, publish_date, expiry_date) VALUES (3, 'Basketball Finals: Doors Open at Fire Arena', 'Spectator entry for the Ignis Blazers vs Vulcan Hawks championship clash is now open. Please adhere to student section seating protocols.', 'Schedule', 'URGENT', 1, 1, 1, TRUE, '2026-10-28T20:58:52.782Z', NULL) ON CONFLICT DO NOTHING;
SELECT setval(pg_get_serial_sequence('announcements', 'id'), coalesce(max(id), 1)) FROM announcements;

-- --------------------------------------------------------
-- Table: audit_logs (2 records)
-- --------------------------------------------------------
INSERT INTO audit_logs (id, user_id, action, entity, entity_id, details, ip_address, created_at) VALUES (1, 1, 'SYSTEM_SEED', 'SYSTEM', 1, '{"message":"Initialized Asmita 2026 sports fest demo dataset"}'::jsonb, '127.0.0.1', '2026-10-28T20:58:52.782Z') ON CONFLICT DO NOTHING;
INSERT INTO audit_logs (id, user_id, action, entity, entity_id, details, ip_address, created_at) VALUES (2, 3, 'UPDATE_SCORE', 'MATCH', 1, '{"score_a":"68","score_b":"72","quarter":"Q4"}'::jsonb, '127.0.0.1', '2026-10-28T20:58:52.782Z') ON CONFLICT DO NOTHING;
SELECT setval(pg_get_serial_sequence('audit_logs', 'id'), coalesce(max(id), 1)) FROM audit_logs;

-- --------------------------------------------------------
-- Table: site_content (9 records)
-- --------------------------------------------------------
INSERT INTO site_content (key, section, label, value) VALUES ('site_title', 'general', 'Site Title', 'Asmita 2026 — Annual Sports Fest of IIIT Allahabad') ON CONFLICT DO NOTHING;
INSERT INTO site_content (key, section, label, value) VALUES ('site_tagline', 'general', 'Tagline', 'The Premier Inter-Collegiate Sports Fest of IIIT Allahabad. Strive for Excellence, Revel in Glory.') ON CONFLICT DO NOTHING;
INSERT INTO site_content (key, section, label, value) VALUES ('hero_title', 'hero', 'Hero Title', 'Asmita 2026') ON CONFLICT DO NOTHING;
INSERT INTO site_content (key, section, label, value) VALUES ('hero_subtitle', 'hero', 'Hero Subtitle', 'The Annual Sports Fest of IIIT Allahabad. November 14–15, 2026. Strive for Excellence, Revel in Glory.') ON CONFLICT DO NOTHING;
INSERT INTO site_content (key, section, label, value) VALUES ('about_text', 'about', 'About Fest', 'Asmita is the Annual Sports Fest of IIIT Allahabad. As one of the largest sports fests in India, it is a medium to promote sports and inculcate healthy sportsmanship in young minds in order to feed an arduous tomorrow. Featuring collegiate athletes competing across outdoor athletics, field sports, racket tournaments, aquatic events, and esports.') ON CONFLICT DO NOTHING;
INSERT INTO site_content (key, section, label, value) VALUES ('contact_email', 'contact', 'Contact Email', 'asmita@iiita.ac.in') ON CONFLICT DO NOTHING;
INSERT INTO site_content (key, section, label, value) VALUES ('contact_phone', 'contact', 'Contact Phone', '+91 9330319099 / +91 9068322490') ON CONFLICT DO NOTHING;
INSERT INTO site_content (key, section, label, value) VALUES ('contact_address', 'contact', 'Address', 'Asmita Headquarters, IIIT-Allahabad, Devghat Jhalwa, Prayagraj, Uttar Pradesh - 211015') ON CONFLICT DO NOTHING;
INSERT INTO site_content (key, section, label, value) VALUES ('admin_email', 'admin', 'Admin Contact', 'osc@iiita.ac.in') ON CONFLICT DO NOTHING;
SELECT setval(pg_get_serial_sequence('site_content', 'id'), coalesce(max(id), 1)) FROM site_content;

-- --------------------------------------------------------
-- Table: speakers (3 records)
-- --------------------------------------------------------
INSERT INTO speakers (id, name, role, bio, image_url, topic, display_order, is_active) VALUES (1, 'Dr. P. Nagabhushan', 'Patron & Director, IIIT Allahabad', 'Leading scholar and institutional administrator dedicated to empowering youth through national collegiate athletics.', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80', 'Sportsmanship & Discipline in Higher Education', 1, TRUE) ON CONFLICT DO NOTHING;
INSERT INTO speakers (id, name, role, bio, image_url, topic, display_order, is_active) VALUES (2, 'Harsh Meena', 'Overall Coordinator, Asmita 2026', 'Student athlete and chief organizer orchestrating the 2026 edition of Asmita sports fest.', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80', 'Collegiate Leadership and Team Athletics', 2, TRUE) ON CONFLICT DO NOTHING;
INSERT INTO speakers (id, name, role, bio, image_url, topic, display_order, is_active) VALUES (3, 'Hritik Chauhan', 'Chief Coordinator, Sports Council (SPIRITS)', 'Steering the technical tournament committees, referee councils, and inter-IIIT sports meets.', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80', 'Modern Sports Infrastructure & Logistics', 3, TRUE) ON CONFLICT DO NOTHING;
SELECT setval(pg_get_serial_sequence('speakers', 'id'), coalesce(max(id), 1)) FROM speakers;

-- --------------------------------------------------------
-- Table: sponsors (6 records)
-- --------------------------------------------------------
INSERT INTO sponsors (id, name, category, logo_url, website_url, display_order, is_active) VALUES (1, 'PaisaWapas', 'Title Sponsor', 'https://images.unsplash.com/photo-1599305445671-ac291c95aaa9?auto=format&fit=crop&w=400&q=80', 'https://www.paisawapas.com', 1, TRUE) ON CONFLICT DO NOTHING;
INSERT INTO sponsors (id, name, category, logo_url, website_url, display_order, is_active) VALUES (2, 'Safe Express', 'Logistics Partner', 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=400&q=80', 'https://www.safexpress.com', 2, TRUE) ON CONFLICT DO NOTHING;
INSERT INTO sponsors (id, name, category, logo_url, website_url, display_order, is_active) VALUES (3, 'insightONe', 'Associate Sponsor', 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=400&q=80', 'https://insightone.com', 3, TRUE) ON CONFLICT DO NOTHING;
INSERT INTO sponsors (id, name, category, logo_url, website_url, display_order, is_active) VALUES (4, 'NoticeBard', 'Media Partner', 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?auto=format&fit=crop&w=400&q=80', 'https://noticebard.com', 4, TRUE) ON CONFLICT DO NOTHING;
INSERT INTO sponsors (id, name, category, logo_url, website_url, display_order, is_active) VALUES (5, 'FirstToSports', 'Sports Equipment Partner', 'https://images.unsplash.com/photo-1517649763962-0c623266ddc0?auto=format&fit=crop&w=400&q=80', 'https://firsttosports.com', 5, TRUE) ON CONFLICT DO NOTHING;
INSERT INTO sponsors (id, name, category, logo_url, website_url, display_order, is_active) VALUES (6, 'Go4food', 'Food & Beverage Partner', 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=400&q=80', 'https://go4food.in', 6, TRUE) ON CONFLICT DO NOTHING;
SELECT setval(pg_get_serial_sequence('sponsors', 'id'), coalesce(max(id), 1)) FROM sponsors;

-- --------------------------------------------------------
-- Table: schedule_slots (6 records)
-- --------------------------------------------------------
INSERT INTO schedule_slots (id, title, sport_category, event_date, start_time, end_time, venue, description) VALUES (1, 'Grand Inauguration & Torch Lighting', 'Ceremony', 'Day 1 - March 15', '09:00 AM', '11:00 AM', 'Main Athletic Arena', 'Official March Past of all collegiate delegations and lighting of the fest cauldron.') ON CONFLICT DO NOTHING;
INSERT INTO schedule_slots (id, title, sport_category, event_date, start_time, end_time, venue, description) VALUES (2, 'Basketball Championship League Match', 'Basketball', 'Day 1 - March 15', '11:30 AM', '02:00 PM', 'Outdoor Basketball Complex', 'Inter-IIIT League fixtures featuring top collegiate basketball teams.') ON CONFLICT DO NOTHING;
INSERT INTO schedule_slots (id, title, sport_category, event_date, start_time, end_time, venue, description) VALUES (3, 'Football Quarter-Final Clash', 'Football', 'Day 2 - March 16', '03:00 PM', '05:00 PM', 'Football Turf Ground', 'High-stakes knockout battle for semifinals entry.') ON CONFLICT DO NOTHING;
INSERT INTO schedule_slots (id, title, sport_category, event_date, start_time, end_time, venue, description) VALUES (4, 'Badminton Men''s & Women''s Singles', 'Badminton', 'Day 2 - March 16', '10:00 AM', '01:00 PM', 'SAC Indoor Sports Complex', 'Round of 16 and Quarterfinals.') ON CONFLICT DO NOTHING;
INSERT INTO schedule_slots (id, title, sport_category, event_date, start_time, end_time, venue, description) VALUES (5, 'Swimming Aquatics 50m Sprint Heats', 'Swimming', 'Day 3 - March 17', '08:30 AM', '12:00 PM', 'Olympic Standard Pool', 'Timed heats and medal podium races.') ON CONFLICT DO NOTHING;
INSERT INTO schedule_slots (id, title, sport_category, event_date, start_time, end_time, venue, description) VALUES (6, 'Closing Ceremony & Shield Presentation', 'Ceremony', 'Day 3 - March 17', '06:00 PM', '08:30 PM', 'Main Auditorium', 'Awarding the coveted Asmita Overall Championship Shield.') ON CONFLICT DO NOTHING;
SELECT setval(pg_get_serial_sequence('schedule_slots', 'id'), coalesce(max(id), 1)) FROM schedule_slots;

-- --------------------------------------------------------
-- Table: team_members (5 records)
-- --------------------------------------------------------
INSERT INTO team_members (id, name, role, phone, email, image_url, social_link, display_order) VALUES (1, 'Harsh Meena', 'Overall Coordinator', '+91 9330319099', 'asmita@iiita.ac.in', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80', '', 1) ON CONFLICT DO NOTHING;
INSERT INTO team_members (id, name, role, phone, email, image_url, social_link, display_order) VALUES (2, 'Hritik Chauhan', 'Overall Coordinator', '+91 9068322490', 'asmita@iiita.ac.in', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80', 'https://facebook.com/asmitaiiita', 2) ON CONFLICT DO NOTHING;
INSERT INTO team_members (id, name, role, phone, email, image_url, social_link, display_order) VALUES (3, 'Garvit Sharma', 'Web Development Lead', '+91 98765 00003', 'web@iiita.ac.in', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80', 'https://github.com/AsmitaIIITA', 3) ON CONFLICT DO NOTHING;
INSERT INTO team_members (id, name, role, phone, email, image_url, social_link, display_order) VALUES (4, 'Priya Sharma', 'Creatives & Media Lead', '+91 98765 00004', 'creatives@iiita.ac.in', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80', '', 4) ON CONFLICT DO NOTHING;
INSERT INTO team_members (id, name, role, phone, email, image_url, social_link, display_order) VALUES (5, 'Ashish Sen', 'Sponsorship & PR Coordinator', '+91 98765 00005', 'sponsor@iiita.ac.in', 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80', 'https://linkedin.com', 5) ON CONFLICT DO NOTHING;
SELECT setval(pg_get_serial_sequence('team_members', 'id'), coalesce(max(id), 1)) FROM team_members;

-- --------------------------------------------------------
-- Table: registration_cards (5 records)
-- --------------------------------------------------------
INSERT INTO registration_cards (id, title, event_name, team_size, fee, deadline, registration_url, description, is_open) VALUES (1, 'Inter-IIIT Contingent Pass', 'All Events - Official Delegation', '15-50 Athletes', '₹5000 / Contingent', 'March 10, 2026', '/register', 'Official institutional entry package including accommodation, transport, and athlete passes.', TRUE) ON CONFLICT DO NOTHING;
INSERT INTO registration_cards (id, title, event_name, team_size, fee, deadline, registration_url, description, is_open) VALUES (2, 'Football 11v11 Championship', 'Football', '11-18 Players', '₹1500 / Team', 'March 12, 2026', '/register', 'Grass turf tournament with official AIFF certified referees.', TRUE) ON CONFLICT DO NOTHING;
INSERT INTO registration_cards (id, title, event_name, team_size, fee, deadline, registration_url, description, is_open) VALUES (3, 'Basketball 5v5 Cup', 'Basketball', '5-12 Players', '₹1200 / Team', 'March 12, 2026', '/register', 'Standard FIBA regulations tournament on floodlit court.', TRUE) ON CONFLICT DO NOTHING;
INSERT INTO registration_cards (id, title, event_name, team_size, fee, deadline, registration_url, description, is_open) VALUES (4, 'Badminton Open (Singles & Doubles)', 'Badminton', '1-4 Players', '₹400 / Athlete', 'March 13, 2026', '/register', 'Indoor court singles and doubles tournament with synthetic matting.', TRUE) ON CONFLICT DO NOTHING;
INSERT INTO registration_cards (id, title, event_name, team_size, fee, deadline, registration_url, description, is_open) VALUES (5, 'Esports: Valorant & BGMI', 'Esports Arena', '4-5 Players', '₹500 / Team', 'March 14, 2026', '/register', 'LAN esports championship with live casting.', TRUE) ON CONFLICT DO NOTHING;
SELECT setval(pg_get_serial_sequence('registration_cards', 'id'), coalesce(max(id), 1)) FROM registration_cards;

-- --------------------------------------------------------
-- Table: info_cards (4 records)
-- --------------------------------------------------------
INSERT INTO info_cards (id, title, category, badge_text, content, link_url, display_order) VALUES (1, 'Campus Accommodations', 'Facilities', 'Hostel A & B', 'Separate air-cooled hostel wings allocated for visiting boys and girls contingents with 24x7 security, Wi-Fi, and hot water.', '/accommodation', 1) ON CONFLICT DO NOTHING;
INSERT INTO info_cards (id, title, category, badge_text, content, link_url, display_order) VALUES (2, 'Prize Pool & Medals', 'Awards', '₹2,50,000+', 'Cash prizes, gold, silver, and bronze elemental medals awarded across all disciplines, plus the coveted Asmita Championship Shield.', '/leaderboard', 2) ON CONFLICT DO NOTHING;
INSERT INTO info_cards (id, title, category, badge_text, content, link_url, display_order) VALUES (3, 'Sports Rulebook 2026', 'Rules', 'Official', 'Comprehensive guideline document covering athlete eligibility, match formats, tie-breaker criteria, and disciplinary conduct.', '/sports', 3) ON CONFLICT DO NOTHING;
INSERT INTO info_cards (id, title, category, badge_text, content, link_url, display_order) VALUES (4, 'Medical & Emergency Support', 'Safety', '24x7 Ready', 'On-campus health center staffed with medical officers, physiotherapists, and an ambulance on standby throughout all matches.', '/contact', 4) ON CONFLICT DO NOTHING;
SELECT setval(pg_get_serial_sequence('info_cards', 'id'), coalesce(max(id), 1)) FROM info_cards;


