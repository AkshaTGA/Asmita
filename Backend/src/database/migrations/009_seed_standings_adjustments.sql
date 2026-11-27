-- 009: preserve today's public standings under the "derived + adjustment" model.
-- adjust_x = current total - total derived from COMPLETED matches, so nothing visible changes.
-- Stored points already equal the scoring formula for every team, so adjust_points stays 0.
-- Idempotent: only rows still at 0/0/0 are touched.
WITH derived AS (
  SELECT t.id,
         COUNT(m.id) FILTER (WHERE m.winner_team_id = t.id) AS w,
         COUNT(m.id) FILTER (WHERE m.winner_team_id IS NOT NULL AND m.winner_team_id <> t.id) AS l,
         COUNT(m.id) FILTER (WHERE m.id IS NOT NULL AND m.winner_team_id IS NULL) AS d
  FROM teams t
  LEFT JOIN matches m
    ON m.status = 'COMPLETED' AND (m.team_a_id = t.id OR m.team_b_id = t.id)
  GROUP BY t.id
)
UPDATE teams t
SET adjust_wins = t.wins - derived.w,
    adjust_losses = t.losses - derived.l,
    adjust_draws = t.draws - derived.d
FROM derived
WHERE derived.id = t.id
  AND t.adjust_wins = 0 AND t.adjust_losses = 0 AND t.adjust_draws = 0;
