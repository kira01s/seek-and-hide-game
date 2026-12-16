-- cum arata personajul jucatorului: unul cand se ascunde, altul cand cauta
-- forma e stabilita de joc (components/game/character/look.ts); baza de date doar o pastreaza
alter table public.profiles
  add column appearance jsonb not null default '{}'::jsonb
  check (jsonb_typeof(appearance) = 'object' and pg_column_size(appearance) < 4096);

grant update (appearance) on public.profiles to authenticated;
