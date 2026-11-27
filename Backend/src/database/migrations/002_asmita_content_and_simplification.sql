-- Migration 002: Asmita Website Content & Admin Simplification
-- Supports the 7 Quick Modifiers: Site Text, Speakers, Sponsors, Schedule Slots, Team Members, Registration Cards, Info Cards

-- 1. Ensure 'admin' and 'public_visitor' roles exist
INSERT INTO roles (id, name, description) 
VALUES (1, 'admin', 'Administrator with full management access')
ON CONFLICT (id) DO NOTHING;

INSERT INTO roles (id, name, description)
VALUES (8, 'public_visitor', 'Standard visitor access')
ON CONFLICT (id) DO NOTHING;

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
