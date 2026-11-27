DROP INDEX IF EXISTS idx_participants_team;
DROP INDEX IF EXISTS idx_announcements_sport;
DROP INDEX IF EXISTS idx_audit_logs_created;
DROP INDEX IF EXISTS idx_matches_scheduled_start;
DROP INDEX IF EXISTS idx_users_role;
DELETE FROM schema_migrations WHERE name = '006_foreign_key_and_lookup_indexes.sql';
