-- 007: matches.status and results.approval_status already have CHECKs; teams.registration_status does not.
-- Existing values on the DB are all 'CONFIRMED'; the API already limits input to these three values.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'teams_registration_status_check') THEN
    ALTER TABLE teams ADD CONSTRAINT teams_registration_status_check
      CHECK (registration_status IN ('CONFIRMED', 'PENDING', 'REJECTED'));
  END IF;
END $$;
