# My Fitness Portal — Update 01

This is the first incremental update from the local Python/SQLite v2 portal to a static GitHub Pages app backed by Supabase.

## Files in this update

- `index.html` — app layout and screens
- `styles.css` — styling
- `config.js` — Supabase project URL and browser publishable key
- `app.js` — authentication, data loading, writes, calendar and logs

## Install into your existing GitHub repository

1. Download and unzip this update.
2. Copy the four files into the **root** of your `my-fitness-portal` repository.
3. Commit and push them to GitHub.
4. In GitHub, open **Settings → Pages**.
5. Under Build and deployment, choose **Deploy from a branch**, select `main` and `/ (root)`, then Save.
6. Wait for the Pages deployment. Your site URL will appear on the Pages screen.

The Supabase URL and publishable key are already configured in `config.js`. The publishable key is intended for browser use. Never add a Supabase `service_role` or secret key to this repository.

## Supabase authentication note

In Supabase, open **Authentication → URL Configuration** and add your GitHub Pages URL to the allowed Site URL / Redirect URLs. During local testing, add `http://localhost:8000` as well.

For easiest first test, use email/password sign-up. If email confirmation is enabled, confirm the email before signing in.

## Local preview

From the repository folder run:

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000`.

## Current scope and known next steps

- Sign-up/sign-in and sign-out
- Per-user cloud targets, daily details, food logs, exercise logs and challenges
- Monthly calendar and target status
- JSON export backup
- Row Level Security is expected to be enabled on all five tables

**Not yet included:** import of the previous SQLite database, edit-in-place for food/exercise entries, custom challenge durations, and a full data migration wizard. Those are planned as incremental follow-ups. Keep your old Python portal folder and `fitness_data.sqlite3` unchanged until the migration is complete.

## Database expectation

The app expects the five tables created by the SQL setup script:
`targets`, `daily_logs`, `food_logs`, `exercise_logs`, `challenges`.

It expects the `user_id` foreign key, unique constraints on `targets.user_id` and `(daily_logs.user_id, daily_logs.log_date)`, and RLS policies that allow each authenticated user to access only their own rows.
