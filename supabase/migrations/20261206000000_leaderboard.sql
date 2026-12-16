-- clasamentul: fiecare runda terminata de cineva logat, cu punctajul ei
-- daily: ziua provocarii, daca runda a fost provocarea zilei (altfel null)
-- numele se ia din profil la inserare (nu il poate alege clientul), iar user_id nu se vede din site
create table if not exists public.scores (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null default 'Player',
  map text not null check (map ~ '^[a-z]{2,24}$'),
  mode text not null check (mode in ('hide', 'seek')),
  difficulty text not null check (difficulty in ('easy', 'normal', 'nightmare')),
  score integer not null check (score between 0 and 30000),
  grade text not null check (grade in ('A', 'B', 'C', 'D', 'E', 'F')),
  won boolean not null,
  daily date,
  created_at timestamptz not null default now()
);

create index if not exists scores_board_idx on public.scores (map, mode, score desc);
create index if not exists scores_daily_idx on public.scores (daily, score desc) where daily is not null;
create index if not exists scores_user_idx on public.scores (user_id, created_at desc);

-- numele din profil; cel mult 40 de runde pe ora de la acelasi cont; provocarea zilei doar pentru ziua de azi
create or replace function public.scores_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.name := coalesce((select p.username from public.profiles p where p.id = new.user_id), 'Player');
  new.created_at := now();
  if new.daily is not null and new.daily not between (now() at time zone 'utc')::date - 1 and (now() at time zone 'utc')::date + 1 then
    raise exception 'daily challenge is over';
  end if;
  if (select count(*) from public.scores s where s.user_id = new.user_id and s.created_at > now() - interval '1 hour') >= 40 then
    raise exception 'too many scores, try again later';
  end if;
  return new;
end;
$$;

drop trigger if exists scores_before_insert on public.scores;
create trigger scores_before_insert
  before insert on public.scores
  for each row execute function public.scores_before_insert();

alter table public.scores enable row level security;

-- oricine vede clasamentul (fara user_id: vezi drepturile pe coloane de mai jos); scrii doar runde ale tale
drop policy if exists "scores_select_all" on public.scores;
create policy "scores_select_all" on public.scores
  for select to anon, authenticated
  using (true);

drop policy if exists "scores_insert_own" on public.scores;
create policy "scores_insert_own" on public.scores
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

revoke all on public.scores from anon, authenticated;
grant select (id, name, map, mode, difficulty, score, grade, won, daily, created_at) on public.scores to anon, authenticated;
grant insert (user_id, map, mode, difficulty, score, grade, won, daily) on public.scores to authenticated;

-- cel mai bun punctaj al fiecaruia: pentru provocarea unei zile (p_daily), sau pe o harta si un rol
create or replace function public.leaderboard(p_daily date default null, p_map text default null, p_mode text default null, p_limit integer default 20)
returns table (name text, map text, mode text, difficulty text, score integer, grade text, won boolean, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select b.name, b.map, b.mode, b.difficulty, b.score, b.grade, b.won, b.created_at
  from (
    select distinct on (s.user_id) s.*
    from public.scores s
    where (p_daily is null or s.daily = p_daily)
      and (p_map is null or s.map = p_map)
      and (p_mode is null or s.mode = p_mode)
    order by s.user_id, s.score desc, s.created_at
  ) b
  order by b.score desc, b.created_at
  limit least(greatest(p_limit, 1), 100);
$$;

-- pe ce loc esti (cu cel mai bun punctaj al tau), in acelasi clasament
create or replace function public.my_rank(p_daily date default null, p_map text default null, p_mode text default null)
returns table (rank bigint, score integer, players bigint)
language sql
stable
security definer
set search_path = ''
as $$
  with best as (
    select s.user_id, max(s.score) as score
    from public.scores s
    where (p_daily is null or s.daily = p_daily)
      and (p_map is null or s.map = p_map)
      and (p_mode is null or s.mode = p_mode)
    group by s.user_id
  ), mine as (
    select b.score from best b where b.user_id = (select auth.uid())
  )
  select (select count(*) from best b where b.score > m.score) + 1, m.score, (select count(*) from best)
  from mine m;
$$;

revoke execute on function public.leaderboard(date, text, text, integer) from public;
revoke execute on function public.my_rank(date, text, text) from public;
grant execute on function public.leaderboard(date, text, text, integer) to anon, authenticated;
grant execute on function public.my_rank(date, text, text) to authenticated;
