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
