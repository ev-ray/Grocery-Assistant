-- Households: both partners share one plan, list, pantry, ratings and product choices.
create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Our kitchen',
  invite_code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)),
  created_at timestamptz not null default now()
);

create table public.household_members (
  household_id uuid not null references public.households(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text,
  joined_at timestamptz not null default now(),
  primary key (household_id, user_id)
);
create index on public.household_members (user_id);

create or replace function public.is_household_member(hid uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.household_members m
    where m.household_id = hid and m.user_id = (select auth.uid())
  );
$$;

-- Weekly plans
create table public.plans (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  week_start date not null,
  status text not null default 'planning' check (status in ('planning', 'ordered')),
  ordered_at timestamptz,
  created_at timestamptz not null default now(),
  unique (household_id, week_start)
);

create table public.plan_meals (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.plans(id) on delete cascade,
  recipe_id text not null,
  position int not null default 0,
  cooked_at timestamptz,
  created_at timestamptz not null default now(),
  unique (plan_id, recipe_id)
);
create index on public.plan_meals (plan_id);

-- Ratings: one current rating per person per recipe, plus notes for tweaking the recipe
create table public.ratings (
  household_id uuid not null references public.households(id) on delete cascade,
  recipe_id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  stars int not null check (stars between 1 and 5),
  notes text,
  updated_at timestamptz not null default now(),
  primary key (household_id, recipe_id, user_id)
);

-- Pantry: leftovers from packages and staples on hand
create table public.pantry_items (
  household_id uuid not null references public.households(id) on delete cascade,
  ingredient_id text not null,
  quantity numeric,                 -- in the ingredient's catalog unit; null for staples tracked by status
  status text not null default 'have' check (status in ('have', 'low', 'out')),
  expires_on date,
  updated_at timestamptz not null default now(),
  primary key (household_id, ingredient_id)
);

-- Walmart products chosen for each ingredient. Several sizes per ingredient are allowed
-- so the planner can choose between a small pack and a bulk pack.
create table public.product_mappings (
  household_id uuid not null references public.households(id) on delete cascade,
  ingredient_id text not null,
  walmart_item_id text not null,
  product_name text not null,
  package_size numeric not null check (package_size > 0),  -- in the ingredient's catalog unit
  price numeric,
  image_url text,
  product_url text,
  in_stock boolean,
  last_checked_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (household_id, ingredient_id, walmart_item_id)
);

-- Row level security: members only
alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.plans enable row level security;
alter table public.plan_meals enable row level security;
alter table public.ratings enable row level security;
alter table public.pantry_items enable row level security;
alter table public.product_mappings enable row level security;

create policy "members read household" on public.households
  for select to authenticated using (public.is_household_member(id));
create policy "members update household" on public.households
  for update to authenticated using (public.is_household_member(id));

create policy "members read membership" on public.household_members
  for select to authenticated using (public.is_household_member(household_id));
create policy "members update own name" on public.household_members
  for update to authenticated using (user_id = (select auth.uid()));

create policy "members manage plans" on public.plans
  for all to authenticated
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));

create policy "members manage plan meals" on public.plan_meals
  for all to authenticated
  using (exists (select 1 from public.plans p where p.id = plan_id and public.is_household_member(p.household_id)))
  with check (exists (select 1 from public.plans p where p.id = plan_id and public.is_household_member(p.household_id)));

create policy "members read ratings" on public.ratings
  for select to authenticated using (public.is_household_member(household_id));
create policy "members write own ratings" on public.ratings
  for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_household_member(household_id));
create policy "members update own ratings" on public.ratings
  for update to authenticated using (user_id = (select auth.uid()));
create policy "members delete own ratings" on public.ratings
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "members manage pantry" on public.pantry_items
  for all to authenticated
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));

create policy "members manage products" on public.product_mappings
  for all to authenticated
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));

-- Creating and joining households goes through these functions
create or replace function public.create_household(household_name text, member_name text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare hid uuid;
begin
  if (select auth.uid()) is null then raise exception 'Not signed in'; end if;
  insert into public.households (name) values (coalesce(nullif(trim(household_name), ''), 'Our kitchen'))
    returning id into hid;
  insert into public.household_members (household_id, user_id, display_name)
    values (hid, (select auth.uid()), nullif(trim(member_name), ''));
  return hid;
end;
$$;

create or replace function public.join_household(code text, member_name text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare hid uuid;
begin
  if (select auth.uid()) is null then raise exception 'Not signed in'; end if;
  select id into hid from public.households where invite_code = upper(trim(code));
  if hid is null then raise exception 'No household uses that code'; end if;
  insert into public.household_members (household_id, user_id, display_name)
    values (hid, (select auth.uid()), nullif(trim(member_name), ''))
    on conflict (household_id, user_id) do nothing;
  return hid;
end;
$$;

revoke execute on function public.create_household(text, text) from public, anon;
revoke execute on function public.join_household(text, text) from public, anon;
grant execute on function public.create_household(text, text) to authenticated;
grant execute on function public.join_household(text, text) to authenticated;
revoke execute on function public.is_household_member(uuid) from public, anon;
grant execute on function public.is_household_member(uuid) to authenticated;
