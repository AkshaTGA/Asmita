-- Migration 005: Leaderboard Points & Tier Management + General Events & Schedules Persistence
-- Safe, idempotent, non-destructive migration

-- 1. Leaderboard Points and Tiers on Users
ALTER TABLE users ADD COLUMN IF NOT EXISTS points INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS tier VARCHAR(20) DEFAULT 'Bronze';
ALTER TABLE users ADD COLUMN IF NOT EXISTS tier_override BOOLEAN DEFAULT FALSE;

-- Ensure constraint on points and tiers safely
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'users_points_non_negative'
  ) THEN
    ALTER TABLE users ADD CONSTRAINT users_points_non_negative CHECK (points >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'users_tier_valid'
  ) THEN
    ALTER TABLE users ADD CONSTRAINT users_tier_valid CHECK (tier IN ('Bronze', 'Silver', 'Gold'));
  END IF;
END $$;

UPDATE users SET points = 0 WHERE points IS NULL;
UPDATE users SET tier = 'Bronze' WHERE tier IS NULL;
UPDATE users SET tier_override = FALSE WHERE tier_override IS NULL;

-- 2. General Events Table (Module 1: Events & Schedules)
CREATE TABLE IF NOT EXISTS events (
  id SERIAL PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  date VARCHAR(100),
  time VARCHAR(100),
  venue VARCHAR(200),
  image_url TEXT DEFAULT '/images/cover.jpg',
  status VARCHAR(50) DEFAULT 'Upcoming',
  category VARCHAR(100) DEFAULT 'General',
  is_published BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Ensure index for fast querying
CREATE INDEX IF NOT EXISTS idx_events_status ON events(status);
CREATE INDEX IF NOT EXISTS idx_events_date ON events(date);

-- 3. Associate General Event Schedules with Events
ALTER TABLE schedule_slots ADD COLUMN IF NOT EXISTS event_id INTEGER REFERENCES events(id) ON DELETE SET NULL;
ALTER TABLE schedule_slots ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
CREATE INDEX IF NOT EXISTS idx_schedule_slots_event ON schedule_slots(event_id);

-- 4. Sync existing timeline_events into events table if not already present
INSERT INTO events (id, title, description, date, time, venue, status, category, is_published, created_at)
SELECT
  te.id,
  te.title,
  te.description,
  COALESCE(TO_CHAR(te.start_time, 'YYYY-MM-DD'), '2026-12-10'),
  COALESCE(TO_CHAR(te.start_time, 'HH12:MI AM'), '10:00 AM'),
  COALESCE(v.name, 'Main Campus Arena'),
  CASE
    WHEN te.status = 'IN_PROGRESS' THEN 'Ongoing'
    WHEN te.status = 'COMPLETED' THEN 'Completed'
    WHEN te.status = 'CANCELLED' THEN 'Cancelled'
    ELSE 'Upcoming'
  END,
  te.event_category,
  te.is_published,
  te.created_at
FROM timeline_events te
LEFT JOIN venues v ON te.venue_id = v.id
ON CONFLICT (id) DO NOTHING;

SELECT setval(pg_get_serial_sequence('events', 'id'), COALESCE((SELECT MAX(id) FROM events), 1));

-- Associate existing schedule slots with events if available
UPDATE schedule_slots 
SET event_id = 1 
WHERE event_id IS NULL AND (title ILIKE '%Inauguration%' OR title ILIKE '%Opening%');
