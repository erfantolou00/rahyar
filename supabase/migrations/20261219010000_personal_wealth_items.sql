create table public.personal_wealth_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('asset', 'receivable', 'liability')),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  amount numeric not null check (amount >= 0 and amount < 1000000000000000000000000),
  created_at timestamptz not null default now()
);

alter table public.personal_wealth_items enable row level security;
alter table public.personal_wealth_items force row level security;
create trigger personal_wealth_items_stamp_owner
  before insert or update on public.personal_wealth_items
  for each row execute function private.stamp_owner();
create policy personal_wealth_items_owner on public.personal_wealth_items
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
revoke all on table public.personal_wealth_items from public, anon;
grant select, insert, update, delete on table public.personal_wealth_items to authenticated;
