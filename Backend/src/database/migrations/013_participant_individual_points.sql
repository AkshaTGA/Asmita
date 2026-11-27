-- 013: individual participant scoring, independent of team scoring.
-- Team points/rank stay on `teams` (points, adjust_points, standing_override from 012).
-- Each roster member (participants) gets their own points and an optional pinned individual rank.
-- Nothing is synchronised between the two. Additive and idempotent. Rollback: down/013_*.sql
ALTER TABLE participants ADD COLUMN IF NOT EXISTS points INTEGER NOT NULL DEFAULT 0;
ALTER TABLE participants ADD COLUMN IF NOT EXISTS standing_override INTEGER;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'participants_points_non_negative') THEN
    ALTER TABLE participants ADD CONSTRAINT participants_points_non_negative CHECK (points >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'participants_standing_override_positive') THEN
    ALTER TABLE participants ADD CONSTRAINT participants_standing_override_positive
      CHECK (standing_override IS NULL OR standing_override >= 1);
  END IF;
END $$;

-- One participant per pinned individual rank.
CREATE UNIQUE INDEX IF NOT EXISTS uq_participants_standing_override
  ON participants (standing_override) WHERE standing_override IS NOT NULL;

-- Captains recorded only as teams.captain_name become roster members, so they can hold individual points.
-- Skipped when the team's roster already has someone with that name (case/space-insensitive).
INSERT INTO participants (team_id, full_name, role)
SELECT t.id, LEFT(btrim(t.captain_name), 100), 'captain'
FROM teams t
WHERE NULLIF(btrim(t.captain_name), '') IS NOT NULL
  AND lower(btrim(t.captain_name)) <> 'team captain' -- placeholder written when no captain was given
  AND NOT EXISTS (
    SELECT 1 FROM participants p
    WHERE p.team_id = t.id
      AND lower(regexp_replace(btrim(p.full_name), '\s+', ' ', 'g')) = lower(regexp_replace(btrim(t.captain_name), '\s+', ' ', 'g'))
  );
