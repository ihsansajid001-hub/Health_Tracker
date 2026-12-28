-- Complete Database Schema for Wellness Platform
-- This includes all tables needed for the full feature set

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- User Profiles (Enhanced)
CREATE TABLE user_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE NOT NULL,
  username VARCHAR(30) UNIQUE NOT NULL,
  full_name VARCHAR(100),
  date_of_birth DATE,
  age INTEGER NOT NULL,
  gender VARCHAR(10) NOT NULL CHECK (gender IN ('male', 'female', 'other')),
  height DECIMAL(5,2) NOT NULL, -- cm
  weight DECIMAL(5,2) NOT NULL, -- kg
  target_weight DECIMAL(5,2),
  activity_level VARCHAR(20) NOT NULL CHECK (activity_level IN ('sedentary', 'light', 'moderate', 'active', 'very_active')),
  primary_goal VARCHAR(30) NOT NULL,
  bmi DECIMAL(4,1),
  bmr INTEGER,
  tdee INTEGER,
  daily_calorie_goal INTEGER,
  daily_water_goal INTEGER,
  sleep_hours_avg DECIMAL(3,1),
  stress_level INTEGER CHECK (stress_level BETWEEN 1 AND 10),
  units_system VARCHAR(10) DEFAULT 'metric' CHECK (units_system IN ('metric', 'imperial')),
  medical_conditions TEXT[],
  current_medications TEXT,
  pregnancy_status VARCHAR(20),
  onboarding_completed BOOLEAN DEFAULT FALSE,
  hide_numbers BOOLEAN NOT NULL DEFAULT FALSE, -- hides calories, weight and BMI
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Sleep Settings
CREATE TABLE sleep_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE NOT NULL,
  target_bedtime TIME NOT NULL DEFAULT '23:00',
  target_wake_time TIME NOT NULL DEFAULT '07:00',
  target_sleep_hours DECIMAL(3,1) NOT NULL DEFAULT 8.0,
  sleep_sounds_enabled BOOLEAN DEFAULT TRUE,
  smart_alarm_enabled BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Sleep Logs (Enhanced)
CREATE TABLE sleep_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  bedtime TIME,
  wake_time TIME,
  hours DECIMAL(3,1) NOT NULL,
  quality INTEGER NOT NULL CHECK (quality BETWEEN 1 AND 10),
  sleep_score INTEGER,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, date)
);

-- Fitness Settings
CREATE TABLE fitness_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE NOT NULL,
  fitness_level VARCHAR(20) NOT NULL DEFAULT 'beginner' CHECK (fitness_level IN ('beginner', 'intermediate', 'advanced')),
  preferred_workout_time VARCHAR(20) DEFAULT 'flexible',
  workout_days_per_week INTEGER DEFAULT 3 CHECK (workout_days_per_week BETWEEN 1 AND 7),
  injuries_limitations TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Workout Logs (Enhanced)
CREATE TABLE workout_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  workout_type VARCHAR(20) NOT NULL DEFAULT 'bodyweight',
  program_name VARCHAR(100),
  workout_name VARCHAR(100),
  duration_minutes INTEGER NOT NULL,
  exercises_completed INTEGER DEFAULT 0,
  lifts JSONB NOT NULL DEFAULT '[]', -- [{ name, sets: [{ kg, reps }] }]
  calories_burned INTEGER,
  difficulty_level VARCHAR(20),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Nutrition Settings
CREATE TABLE nutrition_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE NOT NULL,
  dietary_restriction VARCHAR(50) DEFAULT 'none',
  allergies TEXT[] DEFAULT '{}',
  meals_per_day INTEGER DEFAULT 3 CHECK (meals_per_day BETWEEN 1 AND 8),
  intermittent_fasting BOOLEAN DEFAULT FALSE,
  fasting_schedule VARCHAR(20),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Food Entries (New)
CREATE TABLE food_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  meal_type VARCHAR(20) NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack')),
  name VARCHAR(200) NOT NULL,
  calories INTEGER NOT NULL,
  protein DECIMAL(6,2) DEFAULT 0,
  carbs DECIMAL(6,2) DEFAULT 0,
  fat DECIMAL(6,2) DEFAULT 0,
  serving_grams INTEGER, -- empty for meals typed in by hand
  sugar DECIMAL(7,2), -- grams. Empty here means "not known", not 0
  sodium_mg INTEGER,
  caffeine_mg INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Daily Nutrition Summary (New)
CREATE TABLE daily_nutrition_summary (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  total_calories INTEGER DEFAULT 0,
  total_protein DECIMAL(6,2) DEFAULT 0,
  total_carbs DECIMAL(6,2) DEFAULT 0,
  total_fat DECIMAL(6,2) DEFAULT 0,
  meals_logged INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, date)
);

-- Nutrition Logs (Keep for manual entries)
CREATE TABLE nutrition_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  calories INTEGER NOT NULL,
  protein INTEGER NOT NULL,
  carbs INTEGER,
  fats INTEGER,
  meals_count INTEGER DEFAULT 3,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, date)
);

-- Hydration Settings
CREATE TABLE hydration_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE NOT NULL,
  daily_goal_ml INTEGER NOT NULL DEFAULT 2000,
  reminder_enabled BOOLEAN DEFAULT TRUE,
  reminder_interval_minutes INTEGER DEFAULT 120,
  reminder_start_time TIME DEFAULT '07:00',
  reminder_end_time TIME DEFAULT '22:00',
  preferred_container_size INTEGER DEFAULT 500,
  cups JSONB, -- your own cup sizes
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Daily Hydration Summary (New)
CREATE TABLE daily_hydration_summary (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  total_water_ml INTEGER DEFAULT 0,
  goal_ml INTEGER NOT NULL,
  percentage_achieved DECIMAL(5,2) DEFAULT 0,
  entries_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, date)
);

-- Hydration Logs (Enhanced)
CREATE TABLE hydration_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  water_ml INTEGER NOT NULL,
  target_ml INTEGER NOT NULL,
  drinks JSONB NOT NULL DEFAULT '[]', -- every single drink of the day
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, date)
);

-- Mental Health Settings
CREATE TABLE mental_health_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE NOT NULL,
  mental_health_goals TEXT[] DEFAULT '{}',
  meditation_experience VARCHAR(20) DEFAULT 'beginner',
  preferred_session_length INTEGER DEFAULT 10,
  preferred_wellness_time VARCHAR(20) DEFAULT 'flexible',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Mood Logs (Enhanced)
CREATE TABLE mood_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  mood_score INTEGER NOT NULL CHECK (mood_score BETWEEN 1 AND 6),
  energy_level INTEGER CHECK (energy_level BETWEEN 1 AND 5),
  stress_level INTEGER CHECK (stress_level BETWEEN 1 AND 5),
  anxiety_level INTEGER CHECK (anxiety_level BETWEEN 1 AND 5),
  emotions TEXT[] DEFAULT '{}',
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, date)
);

-- What was in your day, from the daily check-in
CREATE TABLE daily_activities (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  activities TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, date)
);

-- Journal Entries (New)
CREATE TABLE journal_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  title VARCHAR(200),
  content TEXT NOT NULL,
  gratitude_items TEXT[] DEFAULT '{}',
  goals TEXT[] DEFAULT '{}',
  mood_score INTEGER CHECK (mood_score BETWEEN 1 AND 6),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Health Metrics (New)
CREATE TABLE health_metrics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  metric_type VARCHAR(50) NOT NULL,
  value DECIMAL(10,2) NOT NULL,
  unit VARCHAR(20),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Achievements (Enhanced)
CREATE TABLE achievements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  achievement_type VARCHAR(50) NOT NULL,
  title VARCHAR(100) NOT NULL,
  description TEXT,
  icon VARCHAR(50),
  category VARCHAR(20) NOT NULL,
  points INTEGER DEFAULT 0,
  unlocked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Streaks (New)
CREATE TABLE streaks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  streak_type VARCHAR(50) NOT NULL,
  current_streak INTEGER DEFAULT 0,
  longest_streak INTEGER DEFAULT 0,
  last_activity_date DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, streak_type)
);

-- User Reminders (New)
CREATE TABLE user_reminders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  reminder_type VARCHAR(50) NOT NULL,
  title VARCHAR(100) NOT NULL,
  message TEXT,
  scheduled_time TIME NOT NULL,
  days_of_week INTEGER[] DEFAULT '{1,2,3,4,5,6,7}', -- 1=Monday, 7=Sunday
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Weekly Reports (Enhanced)
CREATE TABLE weekly_reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  week_start DATE NOT NULL,
  week_end DATE NOT NULL,
  life_score INTEGER NOT NULL,
  sleep_score INTEGER,
  fitness_score INTEGER,
  nutrition_score INTEGER,
  mind_score INTEGER,
  hydration_score INTEGER,
  strongest_area VARCHAR(20),
  weakest_area VARCHAR(20),
  insights JSONB,
  recommendations JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, week_start)
);

-- Indexes for performance
CREATE INDEX idx_user_profiles_user_id ON user_profiles(user_id);
CREATE INDEX idx_sleep_logs_user_date ON sleep_logs(user_id, date DESC);
CREATE INDEX idx_workout_logs_user_date ON workout_logs(user_id, date DESC);
CREATE INDEX idx_food_entries_user_date ON food_entries(user_id, date DESC);
CREATE INDEX idx_nutrition_logs_user_date ON nutrition_logs(user_id, date DESC);
CREATE INDEX idx_mood_logs_user_date ON mood_logs(user_id, date DESC);
CREATE INDEX idx_journal_entries_user_date ON journal_entries(user_id, date DESC);
CREATE INDEX idx_hydration_logs_user_date ON hydration_logs(user_id, date DESC);
CREATE INDEX idx_health_metrics_user_date ON health_metrics(user_id, date DESC);
CREATE INDEX idx_achievements_user ON achievements(user_id, unlocked_at DESC);
CREATE INDEX idx_streaks_user ON streaks(user_id, streak_type);
CREATE INDEX idx_weekly_reports_user ON weekly_reports(user_id, week_start DESC);

-- Row Level Security (RLS)
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE sleep_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE sleep_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE fitness_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE workout_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE nutrition_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE food_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_nutrition_summary ENABLE ROW LEVEL SECURITY;
ALTER TABLE nutrition_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE hydration_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_hydration_summary ENABLE ROW LEVEL SECURITY;
ALTER TABLE hydration_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE mental_health_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE mood_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE journal_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE health_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE streaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE weekly_reports ENABLE ROW LEVEL SECURITY;

-- RLS Policies (Users can only access their own data)
-- User Profiles
CREATE POLICY "Users can view own profile" ON user_profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own profile" ON user_profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own profile" ON user_profiles FOR UPDATE USING (auth.uid() = user_id);

-- Sleep Settings
CREATE POLICY "Users can manage own sleep settings" ON sleep_settings FOR ALL USING (auth.uid() = user_id);

-- Sleep Logs
CREATE POLICY "Users can manage own sleep logs" ON sleep_logs FOR ALL USING (auth.uid() = user_id);

-- Fitness Settings
CREATE POLICY "Users can manage own fitness settings" ON fitness_settings FOR ALL USING (auth.uid() = user_id);

-- Workout Logs
CREATE POLICY "Users can manage own workout logs" ON workout_logs FOR ALL USING (auth.uid() = user_id);

-- Nutrition Settings
CREATE POLICY "Users can manage own nutrition settings" ON nutrition_settings FOR ALL USING (auth.uid() = user_id);

-- Food Entries
CREATE POLICY "Users can manage own food entries" ON food_entries FOR ALL USING (auth.uid() = user_id);

-- Daily Nutrition Summary
CREATE POLICY "Users can manage own nutrition summary" ON daily_nutrition_summary FOR ALL USING (auth.uid() = user_id);

-- Nutrition Logs
CREATE POLICY "Users can manage own nutrition logs" ON nutrition_logs FOR ALL USING (auth.uid() = user_id);

-- Hydration Settings
CREATE POLICY "Users can manage own hydration settings" ON hydration_settings FOR ALL USING (auth.uid() = user_id);

-- Daily Hydration Summary
CREATE POLICY "Users can manage own hydration summary" ON daily_hydration_summary FOR ALL USING (auth.uid() = user_id);

-- Hydration Logs
CREATE POLICY "Users can manage own hydration logs" ON hydration_logs FOR ALL USING (auth.uid() = user_id);

-- Mental Health Settings
CREATE POLICY "Users can manage own mental health settings" ON mental_health_settings FOR ALL USING (auth.uid() = user_id);

-- Mood Logs
CREATE POLICY "Users can manage own mood logs" ON mood_logs FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can manage own daily activities" ON daily_activities FOR ALL USING (auth.uid() = user_id);

-- Journal Entries
CREATE POLICY "Users can manage own journal entries" ON journal_entries FOR ALL USING (auth.uid() = user_id);

-- Health Metrics
CREATE POLICY "Users can manage own health metrics" ON health_metrics FOR ALL USING (auth.uid() = user_id);

-- Achievements
CREATE POLICY "Users can view own achievements" ON achievements FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own achievements" ON achievements FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Streaks
CREATE POLICY "Users can manage own streaks" ON streaks FOR ALL USING (auth.uid() = user_id);

-- User Reminders
CREATE POLICY "Users can manage own reminders" ON user_reminders FOR ALL USING (auth.uid() = user_id);

-- Weekly Reports
CREATE POLICY "Users can view own reports" ON weekly_reports FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own reports" ON weekly_reports FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Functions to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER update_user_profiles_updated_at BEFORE UPDATE ON user_profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_sleep_settings_updated_at BEFORE UPDATE ON sleep_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_fitness_settings_updated_at BEFORE UPDATE ON fitness_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_nutrition_settings_updated_at BEFORE UPDATE ON nutrition_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_daily_nutrition_summary_updated_at BEFORE UPDATE ON daily_nutrition_summary FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_hydration_settings_updated_at BEFORE UPDATE ON hydration_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_daily_hydration_summary_updated_at BEFORE UPDATE ON daily_hydration_summary FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_mental_health_settings_updated_at BEFORE UPDATE ON mental_health_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_journal_entries_updated_at BEFORE UPDATE ON journal_entries FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_streaks_updated_at BEFORE UPDATE ON streaks FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_user_reminders_updated_at BEFORE UPDATE ON user_reminders FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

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
  removed_at TIMESTAMP WITH TIME ZONE, -- taken down by a moderator
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
CREATE INDEX idx_community_posts_created ON community_posts(created_at DESC);
ALTER TABLE community_posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can add own posts" ON community_posts FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own posts" ON community_posts FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- The name always comes from the author's profile, so nobody can post as someone else
CREATE OR REPLACE FUNCTION set_community_post_author()
RETURNS TRIGGER AS $$
BEGIN
  SELECT username INTO NEW.username FROM public.user_profiles WHERE user_id = NEW.user_id;
  NEW.created_at = NOW();
  NEW.removed_at = NULL; -- only a moderator can set this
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

-- Reports: one per person per post. Nobody can read who reported what
CREATE TABLE community_reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  post_id UUID REFERENCES community_posts(id) ON DELETE CASCADE NOT NULL,
  reason VARCHAR(20) NOT NULL CHECK (reason IN ('unkind', 'spam', 'unsafe', 'other')),
  reviewed BOOLEAN NOT NULL DEFAULT FALSE, -- a moderator has looked at it
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(post_id, user_id)
);
ALTER TABLE community_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own reports" ON community_reports FOR ALL TO authenticated USING (auth.uid() = user_id);

-- Blocks: you no longer see that person's posts
CREATE TABLE community_blocks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  blocked_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  blocked_name VARCHAR(30),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, blocked_id)
);
ALTER TABLE community_blocks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own blocks" ON community_blocks FOR ALL TO authenticated USING (auth.uid() = user_id);

-- A post is hidden from everyone after three open reports, or when a moderator took it down
CREATE OR REPLACE FUNCTION post_is_hidden(post UUID) RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT (SELECT count(*) >= 3 FROM public.community_reports WHERE post_id = post AND NOT reviewed)
    OR EXISTS (SELECT 1 FROM public.community_posts WHERE id = post AND removed_at IS NOT NULL)
$$;

-- You always see your own posts. You don't see posts you reported, people you blocked, or hidden posts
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

-- Guided CBT exercises: private, and only saved when someone chooses to
CREATE TABLE cbt_entries (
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
CREATE POLICY "Users can manage own CBT entries" ON cbt_entries FOR ALL TO authenticated USING (auth.uid() = user_id);

-- Moderators. Nobody can add themselves: the owner does it in the SQL Editor (see PLAN.md)
CREATE TABLE moderators (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
ALTER TABLE moderators ENABLE ROW LEVEL SECURITY;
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

-- Where someone is in a workout program, their meditation courses and a fast, the same on every device
CREATE TABLE user_progress (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  kind VARCHAR(20) NOT NULL CHECK (kind IN ('program', 'courses', 'fasting')),
  value JSONB, -- empty when a fast was ended
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, kind)
);
ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own progress" ON user_progress FOR ALL TO authenticated USING (auth.uid() = user_id);
