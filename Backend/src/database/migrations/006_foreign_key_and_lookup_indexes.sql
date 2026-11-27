-- 006: additive lookup indexes (no data changes). Rollback: down/006_*.sql
CREATE INDEX IF NOT EXISTS idx_participants_team ON participants (team_id);
CREATE INDEX IF NOT EXISTS idx_announcements_sport ON announcements (sport_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_matches_scheduled_start ON matches (scheduled_start);
CREATE INDEX IF NOT EXISTS idx_users_role ON users (role_id);
