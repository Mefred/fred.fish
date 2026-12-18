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

## PT solver

The website runs the solver in a browser worker. Astro publishes the WASM from the function directory as a static asset. Sign-in controls the form, but the WASM is public. Browser solves do not call the function or write request logs.

### Legacy server endpoint

Apply `migrations/202612170001_pt_solver.sql` in the project SQL editor after the existing migrations. From the repository root, deploy with `supabase functions deploy pt-solver --project-ref ftlrwltlfwvabpiijknj`. The function bundles the supplied WASM from its own directory. The function verifies tokens through Auth itself and uses the server service role to insert logs.

Administrators can review requests in the SQL editor with
`select requested_at, user_id, filename from public.pt_solver_log order by requested_at desc limit 100;`
Filenames are client supplied. Entries record attempts before execution and are deleted when the account is deleted. No automatic time limit is configured.

Run `node scripts/test-pt-solver.mjs` with Node 22.18+ for local checks with mocked Auth and database calls. These checks cover the legacy endpoint.
