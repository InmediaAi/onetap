-- Shared /look/[id] pages now load through /api/looks/[id] with the service
-- role. Clients may only SELECT their own generated_looks rows.

drop policy if exists "public read looks" on public.generated_looks;
drop policy if exists "read own looks" on public.generated_looks;

create policy "read own looks"
  on public.generated_looks
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- Anon no longer needs table SELECT; the share route uses the service role.
revoke select on table public.generated_looks from anon;
