-- Rollback for 20270102071100_generated_looks_owner_select.sql

drop policy if exists "read own looks" on public.generated_looks;
drop policy if exists "public read looks" on public.generated_looks;

create policy "public read looks"
  on public.generated_looks
  for select
  using (true);

grant select on table public.generated_looks to anon, authenticated;
