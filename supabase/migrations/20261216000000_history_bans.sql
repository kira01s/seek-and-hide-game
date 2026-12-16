-- istoricul rundelor tale, si banurile din /admin
-- un cont banat nu mai poate trimite runde, nu mai apare in clasament si nu mai poate intra in joc (vezi is_banned)

create table if not exists public.bans (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  reason text not null default '' check (char_length(reason) <= 200),
  banned_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.bans enable row level security;
-- nicio politica: din site nu se citeste si nu se scrie; doar functiile de mai jos se uita in el

-- esti banat? (doar despre tine; motivul il vezi, ca sa stii de ce)
create or replace function public.is_banned()
returns table (banned boolean, reason text)
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.bans b where b.user_id = (select auth.uid())),
    (select b.reason from public.bans b where b.user_id = (select auth.uid()));
$$;

-- un cont banat nu mai trimite runde (in rest, la fel ca inainte)
create or replace function public.scores_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.bans b where b.user_id = new.user_id) then
    raise exception 'account suspended';
  end if;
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

-- clasamentul si locul tau, fara conturile banate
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
      and not exists (select 1 from public.bans x where x.user_id = s.user_id)
    order by s.user_id, s.score desc, s.created_at
  ) b
  order by b.score desc, b.created_at
  limit least(greatest(p_limit, 1), 100);
$$;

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
      and not exists (select 1 from public.bans x where x.user_id = s.user_id)
    group by s.user_id
  ), mine as (
    select b.score from best b where b.user_id = (select auth.uid())
  )
  select (select count(*) from best b where b.score > m.score) + 1, m.score, (select count(*) from best)
  from mine m;
$$;

-- rundele tale, cele mai noi intai (user_id nu se poate citi din site: de aceea o functie)
create or replace function public.my_history(p_limit integer default 50, p_before timestamptz default null)
returns table (map text, mode text, difficulty text, score integer, grade text, won boolean, daily date, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select s.map, s.mode, s.difficulty, s.score, s.grade, s.won, s.daily, s.created_at
  from public.scores s
  where s.user_id = (select auth.uid())
    and (p_before is null or s.created_at < p_before)
  order by s.created_at desc
  limit least(greatest(p_limit, 1), 100);
$$;

-- /admin: jucatorii (cauti dupa nume), cu cate runde au, cel mai bun scor si daca sunt banati
create or replace function public.admin_players(p_search text default null)
returns table (id uuid, username text, created_at timestamptz, rounds bigint, best integer, last_played timestamptz, banned boolean, reason text, admin boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed';
  end if;
  return query
    select p.id, p.username, p.created_at, count(s.id), max(s.score), max(s.created_at),
      b.user_id is not null, b.reason, exists (select 1 from public.admins a where a.user_id = p.id)
    from public.profiles p
    left join public.scores s on s.user_id = p.id
    left join public.bans b on b.user_id = p.id
    where p_search is null or p_search = '' or p.username ilike '%' || p_search || '%'
    group by p.id, p.username, p.created_at, b.user_id, b.reason
    order by max(s.created_at) desc nulls last, p.created_at desc
    limit 100;
end;
$$;

-- ban si unban; un admin nu poate fi banat (nici tu pe tine)
create or replace function public.admin_ban(p_user uuid, p_reason text default '')
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed';
  end if;
  if exists (select 1 from public.admins a where a.user_id = p_user) then
    raise exception 'admins cannot be banned';
  end if;
  insert into public.bans (user_id, reason, banned_by)
  values (p_user, left(coalesce(p_reason, ''), 200), (select auth.uid()))
  on conflict (user_id) do update set reason = excluded.reason, banned_by = excluded.banned_by, created_at = now();
end;
$$;

create or replace function public.admin_unban(p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed';
  end if;
  delete from public.bans b where b.user_id = p_user;
end;
$$;

-- ultimele runde trimise (cu id, ca sa poti sterge una), cele mai noi intai
create or replace function public.admin_scores(p_limit integer default 50)
returns table (id bigint, name text, map text, mode text, difficulty text, score integer, grade text, won boolean, daily date, created_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed';
  end if;
  return query
    select s.id, s.name, s.map, s.mode, s.difficulty, s.score, s.grade, s.won, s.daily, s.created_at
    from public.scores s
    order by s.created_at desc
    limit least(greatest(p_limit, 1), 200);
end;
$$;

-- scoate o runda din clasament (un scor imposibil, un nume urat)
create or replace function public.admin_delete_score(p_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed';
  end if;
  delete from public.scores s where s.id = p_id;
end;
$$;

revoke execute on function public.is_banned() from public;
revoke execute on function public.my_history(integer, timestamptz) from public;
revoke execute on function public.admin_players(text) from public;
revoke execute on function public.admin_ban(uuid, text) from public;
revoke execute on function public.admin_unban(uuid) from public;
revoke execute on function public.admin_scores(integer) from public;
revoke execute on function public.admin_delete_score(bigint) from public;
grant execute on function public.is_banned() to authenticated;
grant execute on function public.my_history(integer, timestamptz) to authenticated;
grant execute on function public.admin_players(text) to authenticated;
grant execute on function public.admin_ban(uuid, text) to authenticated;
grant execute on function public.admin_unban(uuid) to authenticated;
grant execute on function public.admin_scores(integer) to authenticated;
grant execute on function public.admin_delete_score(bigint) to authenticated;
