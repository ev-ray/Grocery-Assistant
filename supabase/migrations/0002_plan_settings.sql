-- Allow more than one plan per week (e.g. a second order the same day)
alter table public.plans drop constraint if exists plans_household_id_week_start_key;
create index if not exists plans_household_status_idx on public.plans (household_id, status, created_at desc);
-- How many dinners the household plans per order
alter table public.households add column if not exists meals_per_week int not null default 5 check (meals_per_week between 1 and 14);
