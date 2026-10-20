-- SEEK & HIDE: schema initiala
-- profiles, chapters, scenes, player_progress, inventory, game_sessions + RLS

-- ---------------------------------------------------------------------------
-- utilitare
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles: 1:1 cu auth.users, creat automat la signup
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text check (username ~ '^[A-Za-z0-9_]{3,24}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index profiles_username_lower_key on public.profiles (lower(username));

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- creeaza profilul la signup; username vine din metadata (options.data.username)
-- daca e invalid sau deja luat, profilul se creeaza fara username, ca signup-ul sa nu esueze
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  wanted text := new.raw_user_meta_data ->> 'username';
begin
  if wanted is not null and (
    wanted !~ '^[A-Za-z0-9_]{3,24}$'
    or exists (select 1 from public.profiles p where lower(p.username) = lower(wanted))
  ) then
    wanted := null;
  end if;

  insert into public.profiles (id, username) values (new.id, wanted);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- verificare de disponibilitate pentru formularul de signup (RLS nu lasa citirea altor profiluri)
create or replace function public.username_available(name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (select 1 from public.profiles p where lower(p.username) = lower(name));
$$;

revoke execute on function public.username_available(text) from public;
grant execute on function public.username_available(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- chapters + scenes: continut, doar citire pentru jucatori
-- ---------------------------------------------------------------------------

create table public.chapters (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{1,64}$'),
  position integer not null unique check (position > 0),
  title text not null,
  summary text,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.scenes (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters (id) on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9-]{1,64}$'),
  position integer not null check (position > 0),
  title text not null,
  description text,
  -- configurarea scenei pentru joc (spawn-uri, lumini etc.)
  config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (chapter_id, position),
  unique (chapter_id, slug),
  -- tinta pentru FK-ul compus din player_progress
  unique (chapter_id, id)
);

-- ---------------------------------------------------------------------------
-- player_progress: un rand per jucator per capitol
-- ---------------------------------------------------------------------------

create table public.player_progress (
  user_id uuid not null references public.profiles (id) on delete cascade,
  chapter_id uuid not null references public.chapters (id) on delete cascade,
  current_scene_id uuid,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, chapter_id),
  -- scena curenta trebuie sa apartina capitolului
  foreign key (chapter_id, current_scene_id)
    references public.scenes (chapter_id, id)
    on delete set null (current_scene_id)
);

create index player_progress_chapter_scene_idx on public.player_progress (chapter_id, current_scene_id);

create trigger player_progress_set_updated_at
  before update on public.player_progress
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- inventory: obiectele jucatorului
-- ---------------------------------------------------------------------------

create table public.inventory (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  item_key text not null check (item_key ~ '^[a-z0-9_]{1,64}$'),
  quantity integer not null default 1 check (quantity > 0),
  acquired_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, item_key)
);

create trigger inventory_set_updated_at
  before update on public.inventory
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- game_sessions: fiecare runda jucata
-- ---------------------------------------------------------------------------

create table public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  chapter_id uuid references public.chapters (id) on delete set null,
  role text not null check (role in ('seek', 'hide')),
  outcome text check (outcome in ('won', 'lost', 'abandoned')),
  battery_left smallint check (battery_left between 0 and 100),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  -- o sesiune incheiata are mereu si rezultat, si invers
  check ((ended_at is null) = (outcome is null)),
  check (ended_at is null or ended_at >= started_at)
);

create index game_sessions_user_started_idx on public.game_sessions (user_id, started_at desc);
create index game_sessions_chapter_idx on public.game_sessions (chapter_id);

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.chapters enable row level security;
alter table public.scenes enable row level security;
alter table public.player_progress enable row level security;
alter table public.inventory enable row level security;
alter table public.game_sessions enable row level security;

-- profiles: fiecare isi vede si isi modifica doar profilul; insert doar prin trigger, delete prin cascada
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- continutul publicat e vizibil pentru oricine, inclusiv guest; scrierea doar din dashboard / service role
create policy "chapters_select_published" on public.chapters
  for select to anon, authenticated
  using (is_published);

create policy "scenes_select_published" on public.scenes
  for select to anon, authenticated
  using (exists (
    select 1 from public.chapters c
    where c.id = scenes.chapter_id and c.is_published
  ));

-- player_progress: doar randurile proprii
create policy "player_progress_select_own" on public.player_progress
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "player_progress_insert_own" on public.player_progress
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "player_progress_update_own" on public.player_progress
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "player_progress_delete_own" on public.player_progress
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- inventory: doar randurile proprii
create policy "inventory_select_own" on public.inventory
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "inventory_insert_own" on public.inventory
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "inventory_update_own" on public.inventory
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "inventory_delete_own" on public.inventory
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- game_sessions: pornesti o sesiune deschisa, o poti inchide o singura data, nu o poti sterge
create policy "game_sessions_select_own" on public.game_sessions
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "game_sessions_insert_own" on public.game_sessions
  for insert to authenticated
  with check ((select auth.uid()) = user_id and ended_at is null);

create policy "game_sessions_update_open" on public.game_sessions
  for update to authenticated
  using ((select auth.uid()) = user_id and ended_at is null)
  with check ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- coloane modificabile din client (restul raman fixe dupa insert)
-- ---------------------------------------------------------------------------

revoke update on public.profiles from anon, authenticated;
grant update (username) on public.profiles to authenticated;

revoke update on public.player_progress from anon, authenticated;
grant update (current_scene_id, completed_at) on public.player_progress to authenticated;

revoke update on public.inventory from anon, authenticated;
grant update (quantity) on public.inventory to authenticated;

revoke update on public.game_sessions from anon, authenticated;
grant update (outcome, battery_left, ended_at) on public.game_sessions to authenticated;
