-- Rolls back 008 and 009. Note: restoring NOT NULL on matches.team_*_id fails while TBD matches exist;
-- delete or fill those matches first.
DROP TABLE IF EXISTS home_content;
ALTER TABLE events DROP COLUMN IF EXISTS sort_order;
ALTER TABLE schedule_slots DROP COLUMN IF EXISTS sort_order, DROP COLUMN IF EXISTS is_published, DROP COLUMN IF EXISTS match_id;
DROP TABLE IF EXISTS college_rank_overrides;
ALTER TABLE teams DROP COLUMN IF EXISTS adjust_points, DROP COLUMN IF EXISTS adjust_draws,
  DROP COLUMN IF EXISTS adjust_losses, DROP COLUMN IF EXISTS adjust_wins, DROP COLUMN IF EXISTS is_published;
DROP INDEX IF EXISTS idx_matches_stage;
DROP INDEX IF EXISTS uq_matches_stage_slot;
ALTER TABLE matches DROP COLUMN IF EXISTS is_published, DROP COLUMN IF EXISTS team_b_source,
  DROP COLUMN IF EXISTS team_a_source, DROP COLUMN IF EXISTS stage_slot, DROP COLUMN IF EXISTS stage_id;
ALTER TABLE matches ALTER COLUMN team_a_id SET NOT NULL;
ALTER TABLE matches ALTER COLUMN team_b_id SET NOT NULL;
DROP TABLE IF EXISTS tournament_stages;
DELETE FROM schema_migrations WHERE name IN ('008_tournament_stages_and_publication.sql', '009_seed_standings_adjustments.sql', '010_home_content_defaults.sql');
