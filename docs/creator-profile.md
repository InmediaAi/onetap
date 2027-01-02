# OneTap Creator Profile

Creators sign in with the same OneTap Atelier account (Google / Apple via existing Supabase auth). There is no second account system.

## Routes

| Route | Who | Purpose |
|---|---|---|
| `/creator/[slug]` | Public | Brand-facing page |
| `/creator/edit` | Signed-in creator | Editor with live preview |
| `/creator/dashboard` | Signed-in creator | URL, views, enquiries |

`/creator` remains the existing film builder.

## Apply the migration (do not run on live without approval)

1. Review `supabase/migrations/20270101000000_creator_profile.sql` and `supabase/migrations/20270101000001_creator_profile_hardening.sql`.
2. Apply both, in order, on a **non-production** Supabase project, or locally with `scripts/test-creator-profile-rls.sh`.
3. In Supabase: Project Settings → API → Exposed schemas → add `creator_profile`.
4. Confirm the new buckets exist: `cp-avatars`, `cp-portfolio`, `cp-analytics-screenshots`.
5. Do **not** apply this to the live onetapatelier.com database until Mitul approves.

The migration does not change `public.profiles`, `public.subscriptions`, `handle_new_user`, or the private `avatars` bucket.

## Demo fixtures

Storm (`/creator/storm`) and Giovana Schmitz (`/creator/giovana-schmitz`) load from local fixtures when `CREATOR_PROFILE_DEMO` is not `0` and the environment is not production. Both pages are `noindex` and labelled as demos.

## Feature flags

- `YOUTUBE_API_KEY` — YouTube Data API channel stats
- `X_BEARER_TOKEN` — X public follower count
- Instagram and TikTok: handle normalisation only; stats stay manual
- `TEXT_PROVIDER` / `TEXT_MODEL` — AI intro assist
- `CREATOR_PROFILE_ENQUIRY_EMAIL=1` — Resend notification, off by default
