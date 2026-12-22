-- For a database made before the community and meal planner existed.
-- New databases don't need this file: complete_schema.sql already includes it.

-- Meals you typed in yourself may have no known weight
ALTER TABLE food_entries ALTER COLUMN serving_grams DROP NOT NULL;

-- Meal Plans
CREATE TABLE meal_plans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  meal_type VARCHAR(20) NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack')),
  name VARCHAR(200) NOT NULL,
  calories INTEGER NOT NULL DEFAULT 0,
  protein DECIMAL(6,2) DEFAULT 0,
  carbs DECIMAL(6,2) DEFAULT 0,
  fat DECIMAL(6,2) DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
CREATE INDEX idx_meal_plans_user_date ON meal_plans(user_id, date);
ALTER TABLE meal_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own meal plans" ON meal_plans FOR ALL USING (auth.uid() = user_id);

-- Challenge Members (progress is worked out from the logs, so only the start day is stored)
CREATE TABLE challenge_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  challenge_id VARCHAR(50) NOT NULL,
  started_on DATE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, challenge_id)
);
ALTER TABLE challenge_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own challenges" ON challenge_members FOR ALL USING (auth.uid() = user_id);

-- Community Posts: every logged-in user can read them, only the author can add or delete
CREATE TABLE community_posts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  username VARCHAR(30), -- filled in by the trigger below
  content TEXT NOT NULL CHECK (char_length(btrim(content)) BETWEEN 1 AND 500),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
CREATE INDEX idx_community_posts_created ON community_posts(created_at DESC);
ALTER TABLE community_posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Logged-in users can read posts" ON community_posts FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can add own posts" ON community_posts FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own posts" ON community_posts FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- The name always comes from the author's profile, so nobody can post as someone else
CREATE OR REPLACE FUNCTION set_community_post_author()
RETURNS TRIGGER AS $$
BEGIN
  SELECT username INTO NEW.username FROM public.user_profiles WHERE user_id = NEW.user_id;
  NEW.created_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER set_community_post_author BEFORE INSERT ON community_posts FOR EACH ROW EXECUTE FUNCTION set_community_post_author();

-- Community Likes: one per person per post
CREATE TABLE community_likes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  post_id UUID REFERENCES community_posts(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(post_id, user_id)
);
ALTER TABLE community_likes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Logged-in users can read likes" ON community_likes FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can add own likes" ON community_likes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can remove own likes" ON community_likes FOR DELETE TO authenticated USING (auth.uid() = user_id);
