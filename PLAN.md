# LifeScore plan

This file holds the plan for the app: the idea, every feature, what is built, the safety rules and the setup steps.
It replaces about 20 older guides. Their full text is still in the git history.

## The idea

Six popular apps each do one thing well. LifeScore puts their best features in one place and adds one score.

| Area | Inspired by |
| --- | --- |
| Sleep | ShutEye |
| Fitness | Home Workout |
| Nutrition | MyFitnessPal |
| Mind | BetterMe |
| Hydration | Water Tracker |
| Life Score | Our own idea: one number out of 100 for all of it |

Everything runs on free services: Supabase, Open Food Facts, Groq and features built into the browser.

## Features

`[x]` works, `[~]` partly works, `[ ]` is not built.

### Sleep
- [x] Log bedtime, wake time and quality
- [x] Sleep score, averages and patterns
- [x] Sleep sounds, made in the browser, with a stop timer
- [x] A typical night: general facts for your sleep length, not a measurement
- [~] Snoring detection: a simple sound rule. Tested with made-up sounds, not with real snoring
- [ ] Alarm. The old one never rang, so it was removed. A web page cannot ring reliably when the screen is off.
- [ ] Bedtime reminders
- [ ] Alerts for signs of sleep apnea, insomnia or too little sleep

### Fitness
- [x] Workout log with weekly minutes. Workouts can be added for past days, changed, deleted and brought back
- [x] Strength workouts: sets, reps and weight, with last time's numbers, personal bests and a rest timer. An unfinished workout survives closing the page
- [x] Progress charts for every exercise, and an optional body weight trend (7-day average)
- [x] Exercise library with instructions
- [x] Unsuitable exercises blocked for listed health conditions
- [x] Rest timer
- [x] Programs (30-day beginner, 21-day abs, 28-day HIIT) with a workout for every day. Unsuitable moves are left out
- [x] A kind reminder to rest after 6 active days in a row
- [ ] Voice coach and rep counter

### Nutrition
- [x] Food search and barcode number lookup
- [x] Edit, move, delete and undo any food, on any past day
- [x] Your usual foods in one tap, and "same as the day before" for a meal or a whole day
- [~] Camera barcode scanning: only in browsers with built-in support, mainly Chrome on Android
- [x] Add your own meal or recipe totals
- [x] Calories, protein, carbs and fat against your goals
- [x] Weekly meal planner
- [x] Fasting timer that keeps going when the page is closed, with safety checks
- [x] Allergen warnings
- [x] A kind note, with a link to help, after several days with very little food
- [x] Sugar, sodium and caffeine for each food, with daily limits that follow your health conditions. The page says when a food did not come with these numbers
- [ ] Recipe import from a link
- [ ] Shopping list from the meal plan
- [x] Hide calories, weight and BMI everywhere, with one switch in Settings

### Mind
- [x] Mood, stress, energy and anxiety log, for any past day. Only the mood is required
- [x] Journal with writing prompts
- [x] Meditations and four courses, with a timer, written guidance and optional reading aloud
- [x] Five breathing exercises with a circle that follows your breath. You choose the length, and it ends by itself
- [x] Six guided CBT exercises, one question at a time, with a rating before and after. Saving is a choice, and only your account can read it
- [ ] A daily plan for morning, afternoon and evening
- [ ] Sleep stories

### Hydration
- [x] One-tap cups, your own cup sizes, personal goal
- [x] Every drink saved to your account. Change, delete or undo it, also on past days
- [x] Trends, streaks and milestones
- [x] Water and check-in reminders while the app is open or in the background. They skip what you already did
- [ ] Reminders when the app is closed (needs a push server)
- [x] Installable on a phone, with tabs at the bottom and a page for when there is no connection. Health data is never stored offline
- [ ] Goals that change with the weather or activity
- [x] Warnings at 4 and 5 litres a day, and above 1 litre in an hour. You can still log the drink, so the diary stays true

### Life Score and reports
- [x] Daily check-in: sleep, mood, your day and water in four quick taps, for today or yesterday
- [x] Life Score, trends, balance chart and streaks. One rest day a week does not break a streak
- [x] What affects you: which habits go together with a better or worse mood and sleep (`services/patterns.ts`)
- [x] Weekly report, by AI or by rules
- [ ] PDF export

### Community
- [x] Posts and likes
- [x] Challenges that follow your own logs
- [x] Report a post or block a person. After three reports a post is hidden from everyone
- [x] Moderators see the reported posts and keep them or take them down. They never see who reported a post
- [ ] Comments, friends, groups and leaderboards

### Account
- [x] Email login, Google login, username and password reset
- [x] Three-step setup after sign-up
- [x] Settings for profile, goals, health conditions and allergies
- [~] A longer 13-step setup exists at `/onboarding/complete`, but nothing links to it
- [x] Download your data (one line per day, or everything), delete all logs, or delete the account
- [x] Course, program and fasting progress on every device
- [ ] Imperial units

### Later ideas
- Steps, heart rate, blood pressure, body measurements and cycle tracking
- Apple Health, Google Fit and wearables
- Medication reminders and health records
- Badges, levels and rewards
- Logging without a connection, more languages and larger text
- Paid plans. The `/plans` page shows Pro and Team prices, but there are no payments and those features are not separate.

## What people want from these apps

In December 2026 we read public store reviews: 17,946 on the App Store (44 apps, US) and 1,489 on Google Play (47 apps).
They were sorted by keywords, so the shares are rough. We also looked at the store screenshots and feature lists of those Google Play apps.

| What people complain about most | What we do about it |
| --- | --- |
| Price and paywalls (30% of low App Store reviews) | Everything works for free |
| Lost data, updates that hide things | Entries live in your account, and the past stays editable |
| Slow logging, no way to fix a mistake | A check-in with four taps, one-tap repeats, edit and undo |
| Too many numbers, too much AI | One score first. AI only runs when you ask |
| Guilt, streak pressure | Kind words, and rest is allowed |

## What to build next

1. Log without a connection, and send it later.
2. Reminders that also reach a closed app (this needs a push server).
3. Imperial units.

## How goals are calculated

- **BMR** (energy used at rest, Mifflin-St Jeor): `10 × kg + 6.25 × cm − 5 × age`, then `+5` for men or `−161` for women.
- **Daily calories:** BMR × 1.2 (sedentary), 1.375 (light), 1.55 (moderate), 1.725 (active) or 1.9 (very active).
- **Goal:** 500 less to lose fat, 300 more to gain muscle. Never below BMR.
- **Water:** about 33 to 35 ml per kg.
- **Protein:** about 1.6 g per kg.
- **BMI** is a rough screening number. It is wrong for many athletes, older people and pregnant people, so never make it the main result.

## How "What affects you" works

- It compares your average mood, or sleep quality, on days **with** something and days **without** it, over 90 days.
- Each side needs at least 7 days. A day without a check-in is unknown, not a "no".
- Sleep is compared with the day before that night.
- A difference is shown only when it is at least 3 times bigger than normal ups and downs would explain (a Welch t-value of 3).
- We tested it on made-up people with random days. About 1 in 100 comparisons gave a false link after 20 days, and about 1 in 230 after 90 days.
- It never says that one thing causes the other.

## Safety rules

These came from the research in the old guides. They have not been reviewed by a doctor. Check them against current medical advice before relying on them.

### The app must
- Say it is a wellness app, not a medical device. Never claim to diagnose, treat or cure.
- Show the disclaimer before first use.
- Keep crisis help easy to reach. In the US: call or text 988, or text HOME to 741741.
- Check every helpline number at least once a year. The old eating disorder line (NEDA) closed in 2023, so the app now lists [ANAD](https://nationaleatingdisorders.org/help-support/contact-helpline).
- Tell people to stop and get help for chest pain, fainting, trouble breathing or severe pain.
- Use kind language. Never write "burn off", "cheat meal" or "bad food".

### Daily limits

| What | Limit |
| --- | --- |
| Calories | At least 1,200 (women) or 1,500 (men), and never more than 1,000 below daily need |
| Weight loss | 0.5 to 1 kg a week |
| Water | Note at 4 L, strong warning at 5 L, alert above 1 L an hour |
| All sugar | 90 g, the [reference on food labels](https://www.nhs.uk/live-well/eat-well/food-types/how-does-sugar-in-our-diet-affect-our-health/). The stricter limits for added sugar are not used, because labels rarely say how much was added |
| Sodium | [2,300 mg, or 1,500 mg with high blood pressure](https://www.heart.org/en/healthy-living/healthy-eating/eat-smart/sodium/how-much-sodium-should-i-eat-per-day) |
| Protein | Warn at 2.5 g per kg, alert at 3.5 g per kg, 0.8 g per kg with kidney disease |
| Caffeine | [400 mg, or 200 mg when pregnant or breastfeeding](https://www.efsa.europa.eu/en/topics/topic/caffeine). Coffee counts as 90 mg in 200 ml, black tea as 50 mg in 220 ml |
| Headphones | 60% volume for 60 minutes |
| Exercise | 1 to 2 rest days a week, alert after 6 days in a row |

### Health conditions

| Condition | Avoid | Better |
| --- | --- | --- |
| High blood pressure | Heavy lifting, holding your breath, HIIT | Walking, swimming, cycling |
| Heart disease | Anything before a doctor agrees | Light, supervised exercise |
| Diabetes | Exercise when glucose is below 100 or above 250 mg/dL | Check before, during and after. Carry 15 g of fast carbs |
| Asthma | Cold, dry air | Inhaler 10 to 15 minutes before, long warm-up |
| Pregnancy | Lying flat after 16 weeks, contact sports, falls, heat | Walking, swimming, prenatal yoga. Never suggest weight loss |
| Breastfeeding | Below 1,800 kcal a day | 450 to 500 kcal more, 700 to 1,000 ml more water |
| Back injury | Sit-ups, crunches, twists, toe touches | Bird dog, glute bridge, walking |
| Knee injury | Deep squats, twisting, jumping, running | Shallow squats, swimming, cycling |
| Shoulder injury | Overhead press, upright rows, deep dips | Light rotations, face pulls |
| Neck injury | Neck circles, headstands, hands-behind-head sit-ups | Slow turns, chin tucks |
| Osteoporosis | Bending forward, twisting, jumping | Walking, balance work, back extensions |

### Food allergies
- The nine main allergens are milk, eggs, wheat, soy, tree nuts, peanuts, sesame, fish and shellfish.
- Block or clearly warn when a food lists one the user is allergic to.
- Always say the food database can be incomplete and the label must be checked.

### Fasting
- It works about as well as normal calorie control, not better.
- Not for people who are pregnant, breastfeeding, under 18 or have had an eating disorder.
- People with diabetes should ask their doctor first.
- The timer checks this against the user's age and health conditions (`lib/fasting.ts`).

## Setup details

The basic steps are in the [README](README.md).

### Database
- **New project:** run `supabase/complete_schema.sql` in the Supabase SQL Editor.
- **Older project:** if the database already has the other tables, run `supabase/add_community_and_planner.sql` if it has no `community_posts` table, then `supabase/add_new_features.sql`.
- **Make someone a moderator:** nobody can do this from the app. Run this in the SQL Editor with their email. They then see a Reports tab on the Community page.

  ```sql
  INSERT INTO moderators (user_id) SELECT id FROM auth.users WHERE email = 'you@example.com';
  ```

### Google login
1. In [Google Cloud Console](https://console.cloud.google.com/), create an OAuth client ID for a web app.
2. Add this redirect address: `https://YOUR-PROJECT.supabase.co/auth/v1/callback`.
3. In Supabase, open Authentication, then Providers, then Google. Turn it on and paste the client ID and secret.
4. In Authentication, then URL Configuration, allow `http://localhost:3000/auth/callback` and the same path on your live site.

### Put it online with Vercel
1. Import the GitHub repository in [Vercel](https://vercel.com).
2. Add the values from `.env.local` as environment variables.
3. Deploy, then add the new address to the Supabase list in step 4 above.
4. Sign up on the live site, log something in each area and check it on a phone.

### Common problems

| Problem | What to check |
| --- | --- |
| "Failed to fetch" | The Supabase address in `.env.local`, and that the project isn't paused |
| Nothing saves | That the database file was run |
| Can't log in after sign-up | The confirmation email, or turn confirmation off in Supabase while testing |
| "Provider is not enabled" | Google is not turned on in Supabase |
| Scores show a dash | Normal until something is logged |
| Reports are not written by AI | `GROQ_API_KEY` is missing or over its limit, so the simple rules are used |
