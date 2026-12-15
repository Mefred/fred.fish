# Recall Lab accounts and ranked exams (draft)
Use a development Supabase project first. Never commit service-role credentials.
1. Apply all seven SQL migrations in filename order using the SQL editor or Supabase CLI.
2. From repository root run `node scripts/generate-ranked-bank.mjs ranked-bank.sql` and execute the generated SQL in the SQL editor. Repeat after question-bank changes; previous versions remain available.
3. In Authentication URL configuration set Site URL to https://fred.fish and allow https://fred.fish/account/. Enable email confirmation and configure custom SMTP before public signup.
4. Execute `supabase/tests/ranked_permissions.sql` as administrator. Verify with two test accounts and anonymous access before merging. Test registration, recovery, profile visibility, backup isolation, account deletion, exam grading, duplicate submissions, rate limits and all leaderboard categories.
5. Run the existing Astro build and browser checks, plus `node scripts/test-ranked-bank.mjs`.
## Design
Starting a new ranked attempt invalidates previous unfinished attempts; abandonment is server-side. Ranked exams use authenticated PostgreSQL RPCs, server timestamps, immutable versioned banks and transactional result insertion. Browser writes to ranked results are denied. Practice answer banks are public, so automation cannot be fully prevented.
Cloud progress is limited to 30 private snapshots per account. Account deletion requires a password sign-in within five minutes. Ranked starts require confirmed email. Cloud progress is explicit versioned snapshots, not automatic merge or live synchronization. Restore only replaces keys present in the snapshot; local records are not ranked results. Close other study tabs before restoring. Account deletion removes server-side profile, results, sessions and backups, not local practice records.
## Remaining
- Validate bank generator and migrations against real PostgreSQL/Supabase; verify all question types and exhibits.
- Verify ranked navigation, timer, accessibility and mobile presentation.
- Verify ranked streaks and daily analytics; add optional automatic synchronization and further abuse controls; verify password reauthentication.
- Add automated database integration tests; verify the 2.2.0 changelog.
No production migration has been applied. Do not merge until verified.
