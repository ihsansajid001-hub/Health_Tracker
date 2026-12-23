-- For a database made before these features existed. It is safe to run more than once.
-- New databases don't need this file: complete_schema.sql already includes it.

-- Every single drink, saved with the day's total
ALTER TABLE hydration_logs ADD COLUMN IF NOT EXISTS drinks JSONB NOT NULL DEFAULT '[]';
-- Your own cup sizes. Empty means the standard ones.
ALTER TABLE hydration_settings ADD COLUMN IF NOT EXISTS cups JSONB;

-- A quick check-in may save only the mood
ALTER TABLE mood_logs ALTER COLUMN energy_level DROP NOT NULL;
ALTER TABLE mood_logs ALTER COLUMN stress_level DROP NOT NULL;
ALTER TABLE mood_logs ALTER COLUMN anxiety_level DROP NOT NULL;

-- What was in your day, from the daily check-in
CREATE TABLE IF NOT EXISTS daily_activities (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  activities TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, date)
);
ALTER TABLE daily_activities ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage own daily activities" ON daily_activities;
CREATE POLICY "Users can manage own daily activities" ON daily_activities FOR ALL USING (auth.uid() = user_id);
