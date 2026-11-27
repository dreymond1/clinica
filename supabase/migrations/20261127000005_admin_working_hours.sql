-- Substitui o expediente padrão de forma atômica (tudo ou nada).
create or replace function public.replace_working_hours(p_rows jsonb)
returns void
language plpgsql
volatile
security invoker
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 50 then
    raise exception 'invalid_rows';
  end if;
  delete from public.working_hours where true;
  insert into public.working_hours (weekday, start_time, end_time)
  select (r->>'weekday')::smallint, (r->>'start')::time, (r->>'end')::time
  from jsonb_array_elements(p_rows) as r;
end $$;

revoke execute on function public.replace_working_hours(jsonb) from public, anon;
grant execute on function public.replace_working_hours(jsonb) to authenticated;

-- Bloqueios também em tempo real no painel (RLS garante que só admins recebem)
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.time_blocks;
  end if;
end $$;
