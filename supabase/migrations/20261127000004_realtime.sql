-- =============================================================
--  Tempo real
--
--  Público: as tabelas NÃO são publicadas para o anon. Em vez disso,
--  triggers enviam um aviso sem dados pessoais pelo canal Broadcast
--  público "agenda-public". O site, ao receber, busca de novo
--  get_public_slots().
--
--  Painel: booking_requests e appointments entram na publicação
--  supabase_realtime (postgres_changes). O Realtime respeita RLS,
--  então só administradores recebem os eventos.
-- =============================================================

create or replace function private.broadcast_agenda_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  begin
    perform realtime.send(
      jsonb_build_object('table', tg_table_name, 'at', now()),
      'agenda_changed',
      'agenda-public',
      false
    );
  exception when others then
    -- Nunca impedir uma gravação por falha no envio do aviso
    raise warning 'broadcast_agenda_change falhou: %', sqlerrm;
  end;
  return null;
end $$;

revoke execute on function private.broadcast_agenda_change() from public, anon, authenticated;

create trigger appointments_broadcast after insert or update or delete on public.appointments
  for each statement execute function private.broadcast_agenda_change();
create trigger time_blocks_broadcast after insert or update or delete on public.time_blocks
  for each statement execute function private.broadcast_agenda_change();
create trigger booking_requests_broadcast after insert or update or delete on public.booking_requests
  for each statement execute function private.broadcast_agenda_change();
create trigger working_hours_broadcast after insert or update or delete on public.working_hours
  for each statement execute function private.broadcast_agenda_change();
create trigger clinic_settings_broadcast after update on public.clinic_settings
  for each statement execute function private.broadcast_agenda_change();

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.booking_requests, public.appointments;
  end if;
end $$;
