# My Fitness Portal — Update 02

This release simplifies tracking into one daily entry and adds configurable deficit bands and goal-based challenges.

## Install
1. In Supabase, open SQL Editor and run `update_02_database.sql` once. This is additive; it does not drop tables, users, RLS policies, or existing records.
2. In your GitHub repository, replace `index.html`, `app.js`, and `styles.css` with the files in this ZIP. Keep your existing `config.js` (the included one contains the same project config).
3. Commit and push to the `main` branch. Refresh the GitHub Pages site with a hard refresh (Ctrl/Cmd+Shift+R).

## Daily log
Enter calories consumed, protein, carbs, fat, total daily calories burned, steps, cardio minutes, weights minutes, optional weight and notes. Deficit is total daily burn minus food intake.

## Daily score
One point for each enabled target met: calorie intake ceiling, protein, steps, combined exercise minutes, and minimum deficit. Zero disables a target.

## Calendar colours
Green = deficit within configured minimum/maximum; yellow = other non-negative deficit below the extreme threshold; red = surplus or deficit at/above the excessive threshold. Blank = no intake/burn log.

## Challenges
Single-goal mode uses the first goal field; multi-goal mode allows multiple daily goals. Supported goals: deficit, steps, protein, intake ceiling and exercise minutes. Challenge progress counts days where all selected goals were met among logged days.

## Notes
The portal expects the existing Supabase tables from Update 01. No old food/exercise log migration is performed; the simplified daily log is the new workflow. Existing authentication and per-user RLS remain in place.
