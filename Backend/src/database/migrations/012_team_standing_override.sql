-- 012: admin-editable team standing.
-- Participant standings are team-based: every roster member (participants.team_id) shares their team's
-- overall rank and points. standing_override pins a team to a rank in that overall team ranking
-- (the "Top Teams" order); NULL = ranked by points.
-- Additive and idempotent. Rollback: down/012_*.sql
ALTER TABLE teams ADD COLUMN IF NOT EXISTS standing_override INTEGER;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'teams_standing_override_positive') THEN
    ALTER TABLE teams ADD CONSTRAINT teams_standing_override_positive
      CHECK (standing_override IS NULL OR standing_override >= 1);
  END IF;
END $$;

-- One team per pinned rank.
CREATE UNIQUE INDEX IF NOT EXISTS uq_teams_standing_override
  ON teams (standing_override) WHERE standing_override IS NOT NULL;
