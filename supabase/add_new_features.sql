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

-- Hides calories, weight and BMI
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS hide_numbers BOOLEAN NOT NULL DEFAULT FALSE;

-- Reports: one per person per post. Nobody can read who reported what
CREATE TABLE IF NOT EXISTS community_reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  post_id UUID REFERENCES community_posts(id) ON DELETE CASCADE NOT NULL,
  reason VARCHAR(20) NOT NULL CHECK (reason IN ('unkind', 'spam', 'unsafe', 'other')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(post_id, user_id)
);
ALTER TABLE community_reports ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage own reports" ON community_reports;
CREATE POLICY "Users can manage own reports" ON community_reports FOR ALL TO authenticated USING (auth.uid() = user_id);

-- Blocks: you no longer see that person's posts
CREATE TABLE IF NOT EXISTS community_blocks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  blocked_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  blocked_name VARCHAR(30),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, blocked_id)
);
ALTER TABLE community_blocks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage own blocks" ON community_blocks;
CREATE POLICY "Users can manage own blocks" ON community_blocks FOR ALL TO authenticated USING (auth.uid() = user_id);

-- A post is hidden from everyone after three different people reported it
CREATE OR REPLACE FUNCTION post_is_hidden(post UUID) RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$ SELECT count(*) >= 3 FROM public.community_reports WHERE post_id = post $$;

-- You always see your own posts. You don't see posts you reported, people you blocked, or hidden posts
DROP POLICY IF EXISTS "Logged-in users can read posts" ON community_posts;
CREATE POLICY "Logged-in users can read posts" ON community_posts FOR SELECT TO authenticated USING (
  auth.uid() = user_id OR NOT (
    post_is_hidden(id)
    OR EXISTS (SELECT 1 FROM community_reports r WHERE r.post_id = community_posts.id AND r.user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM community_blocks b WHERE b.blocked_id = community_posts.user_id AND b.user_id = auth.uid())
  )
);

-- Deletes the caller's own account. Every table goes with it, because each one points at the account
CREATE OR REPLACE FUNCTION delete_my_account() RETURNS VOID
LANGUAGE sql SECURITY DEFINER SET search_path = ''
AS $$ DELETE FROM auth.users WHERE id = auth.uid() $$;
REVOKE EXECUTE ON FUNCTION delete_my_account() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION delete_my_account() TO authenticated;

-- Sets, reps and weights: [{ name, sets: [{ kg, reps }] }]
ALTER TABLE workout_logs ADD COLUMN IF NOT EXISTS lifts JSONB NOT NULL DEFAULT '[]';

-- Guided CBT exercises: private, and only saved when someone chooses to
CREATE TABLE IF NOT EXISTS cbt_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  technique VARCHAR(40) NOT NULL,
  answers TEXT[] NOT NULL,
  before_score INTEGER CHECK (before_score BETWEEN 1 AND 10),
  after_score INTEGER CHECK (after_score BETWEEN 1 AND 10),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE cbt_entries ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage own CBT entries" ON cbt_entries;
CREATE POLICY "Users can manage own CBT entries" ON cbt_entries FOR ALL TO authenticated USING (auth.uid() = user_id);

-- Moderators can look at reported posts
ALTER TABLE community_posts ADD COLUMN IF NOT EXISTS removed_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE community_reports ADD COLUMN IF NOT EXISTS reviewed BOOLEAN NOT NULL DEFAULT FALSE;

CREATE OR REPLACE FUNCTION set_community_post_author()
RETURNS TRIGGER AS $$
BEGIN
  SELECT username INTO NEW.username FROM public.user_profiles WHERE user_id = NEW.user_id;
  NEW.created_at = NOW();
  NEW.removed_at = NULL; -- only a moderator can set this
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- A post is hidden from everyone after three open reports, or when a moderator took it down
CREATE OR REPLACE FUNCTION post_is_hidden(post UUID) RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT (SELECT count(*) >= 3 FROM public.community_reports WHERE post_id = post AND NOT reviewed)
    OR EXISTS (SELECT 1 FROM public.community_posts WHERE id = post AND removed_at IS NOT NULL)
$$;

-- Moderators. Nobody can add themselves: the owner does it in the SQL Editor (see PLAN.md)
CREATE TABLE IF NOT EXISTS moderators (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE moderators ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can see if they are a moderator" ON moderators;
CREATE POLICY "Users can see if they are a moderator" ON moderators FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- The posts waiting for a decision, without the names of the people who reported them
CREATE OR REPLACE FUNCTION reported_posts()
RETURNS TABLE (post_id UUID, username VARCHAR, content TEXT, created_at TIMESTAMP WITH TIME ZONE, reports INTEGER, reasons TEXT[], hidden BOOLEAN)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT p.id, p.username, p.content, p.created_at, count(*)::int, array_agg(r.reason::text), public.post_is_hidden(p.id)
  FROM public.community_posts p JOIN public.community_reports r ON r.post_id = p.id AND NOT r.reviewed
  WHERE EXISTS (SELECT 1 FROM public.moderators m WHERE m.user_id = auth.uid())
  GROUP BY p.id
  ORDER BY count(*) DESC, p.created_at
$$;

-- keep: the post stays. remove: only its author still sees it. reopen: undo the last decision
CREATE OR REPLACE FUNCTION moderate_post(post UUID, decision TEXT) RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.moderators m WHERE m.user_id = auth.uid()) THEN
    RAISE EXCEPTION 'Only for moderators';
  END IF;
  IF decision NOT IN ('keep', 'remove', 'reopen') THEN
    RAISE EXCEPTION 'Unknown decision';
  END IF;
  UPDATE public.community_posts SET removed_at = CASE WHEN decision = 'remove' THEN NOW() END WHERE id = post;
  UPDATE public.community_reports SET reviewed = (decision <> 'reopen') WHERE post_id = post;
END;
$$;
REVOKE EXECUTE ON FUNCTION reported_posts() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION moderate_post(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION reported_posts() TO authenticated;
GRANT EXECUTE ON FUNCTION moderate_post(UUID, TEXT) TO authenticated;

-- Sugar, sodium and caffeine for each food. Empty means "not known"
ALTER TABLE food_entries ADD COLUMN IF NOT EXISTS sugar DECIMAL(7,2);
ALTER TABLE food_entries ADD COLUMN IF NOT EXISTS sodium_mg INTEGER;
ALTER TABLE food_entries ADD COLUMN IF NOT EXISTS caffeine_mg INTEGER;

-- Pregnancy from the sign-up questions was kept where the safety checks don't look. Move it to the health conditions, once
UPDATE user_profiles SET
  medical_conditions = array_append(COALESCE(medical_conditions, '{}'), CASE pregnancy_status WHEN 'pregnant' THEN 'pregnancy' ELSE 'breastfeeding' END),
  pregnancy_status = NULL
WHERE pregnancy_status IN ('pregnant', 'breastfeeding');

-- Where someone is in a workout program, their meditation courses and a fast, the same on every device
CREATE TABLE IF NOT EXISTS user_progress (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  kind VARCHAR(20) NOT NULL CHECK (kind IN ('program', 'courses', 'fasting')),
  value JSONB, -- empty when a fast was ended
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, kind)
);
ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage own progress" ON user_progress;
CREATE POLICY "Users can manage own progress" ON user_progress FOR ALL TO authenticated USING (auth.uid() = user_id);
