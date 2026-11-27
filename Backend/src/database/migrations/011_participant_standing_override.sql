-- 011: admin-editable participant standing.
-- standing_override pins a participant to a rank in the participant standings; NULL = ranked by points.
-- Additive and idempotent. Rollback: down/011_*.sql
ALTER TABLE users ADD COLUMN IF NOT EXISTS standing_override INTEGER;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'users_standing_override_positive') THEN
    ALTER TABLE users ADD CONSTRAINT users_standing_override_positive
      CHECK (standing_override IS NULL OR standing_override >= 1);
  END IF;
END $$;

-- One participant per pinned rank.
CREATE UNIQUE INDEX IF NOT EXISTS uq_users_standing_override
  ON users (standing_override) WHERE standing_override IS NOT NULL;
