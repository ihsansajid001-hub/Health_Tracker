-- For a database made before these features existed. It is safe to run more than once.
-- New databases don't need this file: complete_schema.sql already includes it.

-- Every single drink, saved with the day's total
ALTER TABLE hydration_logs ADD COLUMN IF NOT EXISTS drinks JSONB NOT NULL DEFAULT '[]';
-- Your own cup sizes. Empty means the standard ones.
ALTER TABLE hydration_settings ADD COLUMN IF NOT EXISTS cups JSONB;
