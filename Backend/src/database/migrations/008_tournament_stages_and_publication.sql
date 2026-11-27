-- 008: configurable tournament stages, TBD-capable fixtures, standings adjustments,
-- publication flags, schedule links, rank overrides. Additive: no data is removed.
-- Rollback: down/008_*.sql

-- 1. Stages: any number, any names, any order, per sport.
CREATE TABLE IF NOT EXISTS tournament_stages (
  id SERIAL PRIMARY KEY,
  sport_id INT NOT NULL REFERENCES sports(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  stage_order INT NOT NULL DEFAULT 0,
  format VARCHAR(20) NOT NULL DEFAULT 'knockout' CHECK (format IN ('knockout', 'round_robin', 'custom')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (sport_id, name)
);
CREATE INDEX IF NOT EXISTS idx_stages_sport_order ON tournament_stages (sport_id, stage_order);

-- 2. Matches: TBD teams, stage membership, qualification sources, visibility.
--    team_x_source examples:
--      {"type":"winner","match_id":12}  {"type":"loser","match_id":12}  {"type":"rank","stage_id":3,"rank":1}
ALTER TABLE matches ALTER COLUMN team_a_id DROP NOT NULL;
ALTER TABLE matches ALTER COLUMN team_b_id DROP NOT NULL;
ALTER TABLE matches ADD COLUMN IF NOT EXISTS stage_id INT REFERENCES tournament_stages(id) ON DELETE SET NULL;
ALTER TABLE matches ADD COLUMN IF NOT EXISTS stage_slot INT;
ALTER TABLE matches ADD COLUMN IF NOT EXISTS team_a_source JSONB;
ALTER TABLE matches ADD COLUMN IF NOT EXISTS team_b_source JSONB;
ALTER TABLE matches ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT TRUE;
CREATE UNIQUE INDEX IF NOT EXISTS uq_matches_stage_slot ON matches (stage_id, stage_slot)
  WHERE stage_id IS NOT NULL AND stage_slot IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_matches_stage ON matches (stage_id);

-- 3. Teams: visibility and manual standings adjustments (totals = derived from matches + adjustment).
ALTER TABLE teams ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE teams ADD COLUMN IF NOT EXISTS adjust_wins INT NOT NULL DEFAULT 0;
ALTER TABLE teams ADD COLUMN IF NOT EXISTS adjust_losses INT NOT NULL DEFAULT 0;
ALTER TABLE teams ADD COLUMN IF NOT EXISTS adjust_draws INT NOT NULL DEFAULT 0;
ALTER TABLE teams ADD COLUMN IF NOT EXISTS adjust_points INT NOT NULL DEFAULT 0;

-- 4. Manual placement of a college in the championship table.
CREATE TABLE IF NOT EXISTS college_rank_overrides (
  college_name VARCHAR(150) PRIMARY KEY,
  rank INT NOT NULL CHECK (rank >= 1)
);

-- 5. Schedule: link slots to fixtures, ordering and visibility.
ALTER TABLE schedule_slots ADD COLUMN IF NOT EXISTS match_id INT REFERENCES matches(id) ON DELETE SET NULL;
ALTER TABLE schedule_slots ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE schedule_slots ADD COLUMN IF NOT EXISTS sort_order INT NOT NULL DEFAULT 0;
ALTER TABLE events ADD COLUMN IF NOT EXISTS sort_order INT NOT NULL DEFAULT 0;

-- 6. Homepage content blocks (JSON documents keyed by section).
CREATE TABLE IF NOT EXISTS home_content (
  key VARCHAR(50) PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
