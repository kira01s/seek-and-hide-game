-- erorile din browser (jocul a crapat la cineva): oricine poate trimite una, nimeni nu le poate citi din site
-- le vezi doar tu, din Supabase (Table editor), cu cheia de administrator
create table if not exists public.client_errors (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  message text not null check (char_length(message) <= 500),
  stack text check (char_length(stack) <= 2000),
  location text check (char_length(location) <= 40),
  path text check (char_length(path) <= 200),
  agent text check (char_length(agent) <= 300),
  version text check (char_length(version) <= 20)
);

alter table public.client_errors enable row level security;

create policy "client_errors_insert_any" on public.client_errors
  for insert to anon, authenticated
  with check (true);
