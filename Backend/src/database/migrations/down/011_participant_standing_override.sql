-- Rollback for 011_participant_standing_override.sql
DROP INDEX IF EXISTS uq_users_standing_override;
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_standing_override_positive;
ALTER TABLE users DROP COLUMN IF EXISTS standing_override;
-- Remember to also: DELETE FROM schema_migrations WHERE name = '011_participant_standing_override.sql';
