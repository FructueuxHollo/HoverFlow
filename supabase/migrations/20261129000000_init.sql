-- HoverFlow schema. Every row belongs to one user and is protected by row level security.

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  color text not null check (color ~ '^#[0-9a-fA-F]{6}$'),
  position double precision not null default 0,
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 500),
  notes text check (notes is null or char_length(notes) <= 5000),
  category_id uuid,
  recurrence jsonb,
  planned_date date,
  completed_on date,
  position double precision not null default 0,
  paused_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  -- A task can only reference a category of the same user.
  foreign key (category_id, user_id) references public.categories (id, user_id) on delete set null (category_id)
);

-- One row per occurrence of a recurring task that was done or skipped.
create table public.completions (
  task_id uuid not null,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  status text not null default 'done' check (status in ('done', 'skipped')),
  done_at timestamptz not null default now(),
  primary key (task_id, date),
  foreign key (task_id, user_id) references public.tasks (id, user_id) on delete cascade
);

create table public.daily_stats (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  planned integer not null default 0 check (planned >= 0),
  done integer not null default 0 check (done >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, date)
);

create table public.user_settings (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  suggestions_enabled boolean not null default true,
  daily_recap_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index tasks_user_idx on public.tasks (user_id);
create index tasks_user_completed_idx on public.tasks (user_id, completed_on);
create index categories_user_idx on public.categories (user_id);
create index completions_user_date_idx on public.completions (user_id, date);

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger tasks_touch before update on public.tasks
  for each row execute function public.touch_updated_at();
create trigger daily_stats_touch before update on public.daily_stats
  for each row execute function public.touch_updated_at();
create trigger user_settings_touch before update on public.user_settings
  for each row execute function public.touch_updated_at();

alter table public.categories enable row level security;
alter table public.tasks enable row level security;
alter table public.completions enable row level security;
alter table public.daily_stats enable row level security;
alter table public.user_settings enable row level security;

create policy "own categories" on public.categories for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own tasks" on public.tasks for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own completions" on public.completions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own daily stats" on public.daily_stats for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own settings" on public.user_settings for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Live sync between devices.
alter publication supabase_realtime add table public.categories, public.tasks, public.completions, public.user_settings;
