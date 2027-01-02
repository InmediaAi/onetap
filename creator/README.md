# OneTap Creator Profile

Standalone Next.js app for creator profiles. Later intended for `creator.onetapatelier.com/<slug>`. This repo change does not configure that domain or DNS.

It shares the onetap Supabase project (`rulmbjwfecwnzoqlucyk`) so creators can use the same email login as onetapatelier.com.

## Local

```bash
cd creator
cp .env.example .env.local
npm install
npm run dev
```

Without Supabase keys, local preview stores accounts in `creator/.data` and does not send email. Demo pages: `/storm`, `/giovana-schmitz`, and `/mira-solenne` when `CREATOR_DEMO` is on. Demo pages are illustrative.

## Schema choice

Tables live in the `creator_profile` schema, not as `cp_` tables in `public`. That keeps creator rows out of the existing public API and avoids colliding with `public.profiles`. After the migration is applied, add `creator_profile` under Project Settings → API → Exposed schemas. That dashboard click is required for the Supabase client. The migration does not change API settings.

Do not apply `migrations/001_creator_profile.sql` from this branch until Mitul applies it. Rollback: `migrations/001_creator_profile_rollback.sql`.

Profile v2 adds `migrations/002_creator_profile_v2.sql` (same SQL as `supabase/migrations/20270102092600_creator_profile_v2.sql`). It is additive: languages, capabilities, draft payload, case studies, and up to 10 `profile_links`. Do not apply it until Mitul approves. The preview UI falls back to the existing tables if those columns are not there yet.

## Checks

```bash
npm run typecheck
npm run build
npm run test:rls
```

`test:rls` uses local Postgres only.
