# Recall Lab accounts, ranked exams and leaderboards

Production uses the Supabase project already configured for fred.fish. Migrations
`202612140001` through `202612140009` are applied. Version 2.3.0 adds one
incremental migration, `202612150001_ranked_result_modules.sql`, which stores the
validated answer payload for server-computed module breakdowns. If the CLI is not
connected to the project, run `supabase/upgrade-2.3.0.sql` once in the Supabase SQL
Editor. Never edit an already-applied migration and never reset the production
database to apply changes.

## Setup checklist

1. Keep email confirmation enabled and the Resend/SMTP configuration in place.
2. Regenerate and install the ranked bank after question-bank changes:
   `node scripts/generate-ranked-bank.mjs ranked-bank.sql`, then execute the SQL.
   Previous bank versions remain available for old results.
3. Allow `https://fred.fish/account/` in Supabase authentication URL configuration.
4. Run the SQL files under `supabase/tests/` in a disposable development database
   and then run `npm run check`, `npm run build`, `npm run test:browser`,
   `npm run test:ranked-ui`, `npm run validate:links` and
   `node scripts/test-ranked-bank.mjs`.
5. Verify with two test accounts: registration, confirmation, password recovery,
   profile visibility, backup isolation, account deletion, ranked grading,
   duplicate submissions, rate limits, abandoned/resumed sessions and every
   leaderboard category.

## Design

Ranked exams are server-authoritative: timing, grading, session ownership, bank
versioning and submission idempotency live in PostgreSQL RPCs. Starting a new
attempt invalidates prior unfinished attempts; abandonment is explicit and
server-side. Browser writes to ranked results are denied. The practice bank is
public, so ranked exams cannot be fully cheat-proof and do not attempt invasive
monitoring.

Cloud progress is opt-in and limited to 30 private snapshots per account. Account
deletion requires a recent password sign-in and removes server-side profile,
results, sessions, sync data and backups; local practice data is not deleted.
Profile images live in a public storage bucket even when a profile is private.

## Manual verification still required

- Execute the 2.3.0 upgrade SQL and run a ranked exam end to end in production.
- Confirm `finish_ranked_with_breakdown` and `ranked_result_modules` are executable
  by `authenticated` and not by anonymous users.
- Confirm the generated bank contains no `correct` fields in data served to clients.
