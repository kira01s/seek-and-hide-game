-- jucatorul isi poate sterge singur contul din pagina /cont
-- profilul, progresul, inventarul si rundele dispar odata cu el (on delete cascade)
create or replace function public.delete_own_account()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.users where id = auth.uid();
$$;

revoke execute on function public.delete_own_account() from public;
grant execute on function public.delete_own_account() to authenticated;
