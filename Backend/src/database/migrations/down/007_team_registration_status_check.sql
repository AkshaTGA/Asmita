ALTER TABLE teams DROP CONSTRAINT IF EXISTS teams_registration_status_check;
DELETE FROM schema_migrations WHERE name = '007_team_registration_status_check.sql';
