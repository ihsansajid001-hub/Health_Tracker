# LifeScore

A health tracker that turns your sleep, workouts, meals, mood and water into one score out of 100.

Built with Next.js 16, TypeScript, Tailwind CSS and Supabase (PostgreSQL).

## What it does

- **Check in with four taps:** sleep, mood, what was in your day and water.
- **See what affects you:** which habits go together with better mood and sleep. It only speaks up when the difference is bigger than chance, and random data is part of the tests.
- **Stay in control of your data:** download it, delete it, or hide calories and weight completely.
- **Get kind safety notes:** about too much water, too little rest or too little food. They inform and never shame.
- **Log your day:** sleep, workouts, food, mood, journal entries and water.
- **See one score:** each area gets a score for the last 7 days, and together they make your Life Score.
- **Follow your progress:** streaks, trends for up to 90 days and a balance chart.
- **Fix anything:** edit, move, delete or undo any food or drink, on any past day.
- **Log fast:** your usual foods and cups in one tap, or copy the day before.
- **Plan and look up food:** search Open Food Facts, plan the week's meals and get allergen warnings.
- **Know your sugar, sodium and caffeine:** next to daily limits that follow your health conditions.
- **Use it like an app:** install it on your phone, move around with your thumb, and get reminders that stay quiet once you are done.
- **Track your lifts:** sets, reps and weight next to what you did last time, with personal bests and progress charts.
- **Calm down:** guided breathing, and CBT exercises that ask one question at a time.
- **Exercise with care:** exercises that don't suit your listed health conditions are blocked.
- **Follow a plan:** three workout programs and four meditation courses that remember where you are, on every device.
- **Wind down:** sleep sounds made in the browser, with a timer.
- **Join the community:** share posts and take on challenges that follow your own logs.
- **Get a weekly report:** written by AI when a Groq key is set, or by simple rules when it is not.

The app never guesses. If you did not log something, it shows a dash instead of a number.

## How the score works

All the rules are in [services/healthSummary.ts](services/healthSummary.ts).

| Area | Weight | Full marks for |
| --- | --- | --- |
| Sleep | 25% | 7 to 9 hours a night, rated 10 out of 10 |
| Nutrition | 25% | Calories near your goal, enough protein, three meals logged |
| Fitness | 20% | 3 active days and 150 minutes a week |
| Mind | 20% | Good mood, low stress, journaling on 3 days |
| Hydration | 10% | Reaching your water goal |

Areas with no logs are left out, and the other weights are scaled up to fill the gap.

## How your data is protected

- Every request to the app's API must carry the user's login token.
- The API reads the database as that user, never with an admin key.
- Row level security in PostgreSQL limits each user to their own rows. Community posts and likes are the exception: any logged-in user can read them.
- Moderators see reported posts, but never who reported them. Nobody can make themselves a moderator.
- Creating an AI report sends scores, the streak, average sleep and workout minutes to Groq. Names, notes and journal entries are never sent.

## Run it yourself

You need Node.js 22.18 or newer and a free [Supabase](https://supabase.com) project.

1. Install the packages: `npm install`
2. In the Supabase SQL Editor, run everything in [supabase/complete_schema.sql](supabase/complete_schema.sql).
3. Copy `.env.local.example` to `.env.local` and fill in your Supabase URL and anon key. `GROQ_API_KEY` is optional.
4. Start the app with `npm run dev`, then open http://localhost:3000.

Google login, going online and common problems are covered in [PLAN.md](PLAN.md#setup-details).

## Tests

```bash
npm test
npm run lint
```

The tests cover scoring, streaks, missing data, dates, challenges, reminders, food lookup, the food diary, water, the check-in, habit links, safety notes, data export, exercise safety, strength workouts, breathing, CBT exercises, workout programs, progress on two devices, fasting, meditations and sound.

## Project layout

```
app/          Pages and API routes
components/   Interface pieces, grouped by feature
lib/          Supabase client, login helpers, shared hooks
services/     Scoring rules, challenges, workout programs and the weekly report
supabase/     Database schema
tests/        Automated tests
```

## Not finished yet

- Reminders only appear while the app is open or in the background. Reaching a closed app needs a push server.
- Logging needs an internet connection.
- The full feature list, with what is and isn't built, is in [PLAN.md](PLAN.md).

LifeScore is not medical advice.

## License

MIT
