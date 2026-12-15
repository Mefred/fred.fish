# Accounts and ranked Recall Lab (draft)
Apply the migration in a development Supabase project first. The production project URL and publishable key are public; never commit service role credentials.
In Authentication URL configuration set Site URL to https://fred.fish and allow https://fred.fish/account/. Enable email confirmation and configure custom SMTP before public signup.
The account route implements basic authentication and recovery. The schema defaults profiles to private and denies client score writes.
## Remaining before merge
- Integrate account links and profile editor, public profile pages, privacy controls and deletion.
- Generate versioned full-bank, module-group and individual-module categories from quizzes.js, preserving bank-qualified question IDs and matching-question semantics.
- Implement authenticated server-side ranked sessions, server timestamps, answer validation, transactional finalization and rate limits. Public practice answer banks mean automation cannot be prevented entirely.
- Implement best-per-user rankings, period filters, profile statistics and progress sync. Do not import local records as ranked scores.
- Test RLS with two accounts and anonymous access; test email confirmation/recovery, browser flows and Astro build. No production migration has been applied.
