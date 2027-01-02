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

Without Supabase keys, local preview stores accounts in `creator/.data` and does not send email. Demo pages: `/storm` and `/giovana-schmitz`.

## Schema choice

Tables live in the `creator_profile` schema, not as `cp_` tables in `public`. That keeps creator rows out of the existing public API and avoids colliding with `public.profiles`. After the migration is applied, add `creator_profile` under Project Settings → API → Exposed schemas. That dashboard click is required for the Supabase client. The migration does not change API settings.

Do not apply `migrations/001_creator_profile.sql` from this branch until Mitul applies it. Rollback: `migrations/001_creator_profile_rollback.sql`.

## Checks

```bash
npm run typecheck
npm run build
npm run test:rls
```

`test:rls` uses local Postgres only.
