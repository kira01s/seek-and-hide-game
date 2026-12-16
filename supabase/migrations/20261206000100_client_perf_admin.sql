-- cat de bine merge jocul la jucatori: la finalul fiecarei runde, cateva cifre (fara nimic despre cine esti)
-- si pagina /admin: erorile si cifrele astea, citite doar de conturile din tabelul admins
create table if not exists public.client_perf (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  map text check (char_length(map) <= 24),
  mode text check (mode in ('hide', 'seek')),
  quality text check (quality in ('low', 'medium', 'high')),
  -- cadre pe secunda in medie, cate cadre au fost lente (peste 50 ms) din 1000, cel mai lung cadru
  fps real check (fps between 0 and 1000),
  slow_permille integer check (slow_permille between 0 and 1000),
  worst_ms integer check (worst_ms between 0 and 60000),
  seconds integer check (seconds between 0 and 7200),
  -- placa video (doar numele modelului) si latimea ecranului: ca sa stim pe ce merge greu
  gpu text check (char_length(gpu) <= 120),
  screen integer check (screen between 0 and 10000),
  touch boolean,
  version text check (char_length(version) <= 20)
);

alter table public.client_perf enable row level security;

drop policy if exists "client_perf_insert_any" on public.client_perf;
create policy "client_perf_insert_any" on public.client_perf
  for insert to anon, authenticated
  with check (true);

-- cine poate vedea /admin: adaugi id-ul contului tau din Supabase (Authentication -> Users), de exemplu:
-- insert into public.admins (user_id) values ('00000000-0000-0000-0000-000000000000');
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.admins enable row level security;
-- nicio politica: din site nu se citeste si nu se scrie; doar functiile de mai jos se uita in el

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins a where a.user_id = (select auth.uid()));
$$;

-- ultimele erori, grupate dupa mesaj: de cate ori, cand ultima data, pe ce pagina, ce versiune
create or replace function public.admin_errors(p_days integer default 7)
returns table (message text, location text, path text, version text, hits bigint, last_seen timestamptz, stack text, agent text)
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
    select e.message, max(e.location), max(e.path), max(e.version), count(*), max(e.created_at),
      (array_agg(e.stack order by e.created_at desc))[1], (array_agg(e.agent order by e.created_at desc))[1]
    from public.client_errors e
    where e.created_at > now() - make_interval(days => greatest(p_days, 1))
    group by e.message
    order by max(e.created_at) desc
    limit 200;
end;
$$;

-- cifrele de performanta, pe harta si calitate: cate runde, fps median, cadre lente, cel mai rau cadru
create or replace function public.admin_perf(p_days integer default 7)
returns table (map text, mode text, quality text, rounds bigint, fps_median real, fps_p10 real, slow_permille real, worst_p90 real)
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
    select p.map, p.mode, p.quality, count(*),
      (percentile_cont(0.5) within group (order by p.fps))::real,
      (percentile_cont(0.1) within group (order by p.fps))::real,
      avg(p.slow_permille)::real,
      (percentile_cont(0.9) within group (order by p.worst_ms))::real
    from public.client_perf p
    where p.created_at > now() - make_interval(days => greatest(p_days, 1))
    group by p.map, p.mode, p.quality
    order by count(*) desc;
end;
$$;

-- placile video cu cele mai slabe rezultate (cel putin 2 runde)
create or replace function public.admin_gpus(p_days integer default 30)
returns table (gpu text, rounds bigint, fps_median real, slow_permille real)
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
    select coalesce(p.gpu, '?'), count(*), (percentile_cont(0.5) within group (order by p.fps))::real, avg(p.slow_permille)::real
    from public.client_perf p
    where p.created_at > now() - make_interval(days => greatest(p_days, 1))
    group by coalesce(p.gpu, '?')
    having count(*) >= 2
    order by 3 asc
    limit 30;
end;
$$;

revoke execute on function public.is_admin() from public;
revoke execute on function public.admin_errors(integer) from public;
revoke execute on function public.admin_perf(integer) from public;
revoke execute on function public.admin_gpus(integer) from public;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.admin_errors(integer) to authenticated;
grant execute on function public.admin_perf(integer) to authenticated;
grant execute on function public.admin_gpus(integer) to authenticated;
