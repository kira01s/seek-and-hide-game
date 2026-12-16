-- progresul jucatorului: nivel, experienta, provocarile saptamanii, cea mai buna nota pe fiecare locatie
-- forma e stabilita de joc (components/game/progress.ts); baza de date doar o pastreaza
alter table public.profiles
  add column progress jsonb not null default '{}'::jsonb
  check (jsonb_typeof(progress) = 'object' and pg_column_size(progress) < 8192);

grant update (progress) on public.profiles to authenticated;
