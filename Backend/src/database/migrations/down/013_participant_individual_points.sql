-- Rollback for 013_participant_individual_points.sql
-- Captain rows added by 013 are left in place (they are valid roster members); remove manually if needed:
--   DELETE FROM participants WHERE role = 'captain' AND points = 0 AND email IS NULL AND phone IS NULL;
DROP INDEX IF EXISTS uq_participants_standing_override;
ALTER TABLE participants DROP CONSTRAINT IF EXISTS participants_standing_override_positive;
ALTER TABLE participants DROP CONSTRAINT IF EXISTS participants_points_non_negative;
ALTER TABLE participants DROP COLUMN IF EXISTS standing_override;
ALTER TABLE participants DROP COLUMN IF EXISTS points;
-- Remember to also: DELETE FROM schema_migrations WHERE name = '013_participant_individual_points.sql';
