# LifeScore

A health tracker that turns your sleep, workouts, meals, mood and water into one score out of 100.

Built with Next.js 16, TypeScript, Tailwind CSS and Supabase (PostgreSQL).

## What it does

- **Log your day:** sleep, workouts, food, mood, journal entries and water.
- **See one score:** each area gets a score for the last 7 days, and together they make your Life Score.
- **Follow your progress:** streaks, trends for up to 90 days and a balance chart.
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
- Row level security in PostgreSQL limits each user to their own rows.
- Creating an AI report sends scores, the streak, average sleep and workout minutes to Groq. Names, notes and journal entries are never sent.

## Run it yourself

You need Node.js 22.18 or newer and a free [Supabase](https://supabase.com) project.

1. Install the packages: `npm install`
2. In the Supabase SQL Editor, run everything in [supabase/complete_schema.sql](supabase/complete_schema.sql).
3. Copy `.env.local.example` to `.env.local` and fill in your Supabase URL and anon key. `GROQ_API_KEY` is optional.
4. Start the app with `npm run dev`, then open http://localhost:3000.

## Tests

```bash
npm test
```

The tests cover the scoring rules, streaks, missing data and date handling.

## Project layout

```
app/          Pages and API routes
components/   Interface pieces, grouped by feature
lib/          Supabase client, login helpers, shared hooks
services/     Scoring rules and the weekly report
supabase/     Database schema
tests/        Scoring tests
```

## Not finished yet

- The community pages show example posts only.
- Reminders and notifications are not built.

LifeScore is not medical advice.

## License

MIT
