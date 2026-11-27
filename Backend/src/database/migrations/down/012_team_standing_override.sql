-- Rollback for 012_team_standing_override.sql
DROP INDEX IF EXISTS uq_teams_standing_override;
ALTER TABLE teams DROP CONSTRAINT IF EXISTS teams_standing_override_positive;
ALTER TABLE teams DROP COLUMN IF EXISTS standing_override;
-- Remember to also: DELETE FROM schema_migrations WHERE name = '012_team_standing_override.sql';
