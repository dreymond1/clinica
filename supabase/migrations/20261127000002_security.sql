-- =============================================================
--  Segurança: RLS em TODAS as tabelas + privilégios mínimos
--
--  * anon (visitante)     : nenhum acesso às tabelas. Só executa
--                            get_public_slots() (status, sem dados pessoais).
--  * authenticated        : só enxerga/altera algo se estiver em public.admins.
--  * service_role (servidor Next.js) : usado apenas pela Server Action
--    pública para chamar submit_booking_request() após validar zod,
--    honeypot, rate limit e Turnstile.
-- =============================================================

alter table public.admins           enable row level security;
alter table public.clinic_settings  enable row level security;
alter table public.working_hours    enable row level security;
alter table public.time_blocks      enable row level security;
alter table public.booking_requests enable row level security;
alter table public.appointments     enable row level security;

-- Força RLS até para o dono da tabela em contextos não-superusuário
alter table public.admins           force row level security;
alter table public.clinic_settings  force row level security;
alter table public.working_hours    force row level security;
alter table public.time_blocks      force row level security;
alter table public.booking_requests force row level security;
alter table public.appointments     force row level security;

-- Remove os privilégios padrão concedidos pelo Supabase e concede só o necessário
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated, public;

grant select                         on public.admins           to authenticated;
grant select, update                 on public.clinic_settings  to authenticated;
grant select, insert, update, delete on public.working_hours    to authenticated;
grant select, insert, update, delete on public.time_blocks      to authenticated;
grant select, update, delete         on public.booking_requests to authenticated;
grant select, insert, update, delete on public.appointments     to authenticated;

-- ---------------- Políticas (apenas administradores) ----------------
create policy "admins: ver a si mesmo" on public.admins
  for select to authenticated using (user_id = (select auth.uid()));

create policy "settings: admin lê" on public.clinic_settings
  for select to authenticated using ((select public.is_admin()));
create policy "settings: admin altera" on public.clinic_settings
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "working_hours: admin total" on public.working_hours
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "time_blocks: admin total" on public.time_blocks
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "appointments: admin total" on public.appointments
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "requests: admin lê" on public.booking_requests
  for select to authenticated using ((select public.is_admin()));
create policy "requests: admin altera" on public.booking_requests
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "requests: admin apaga" on public.booking_requests
  for delete to authenticated using ((select public.is_admin()));
-- Nenhuma política de INSERT: solicitações entram exclusivamente por
-- public.submit_booking_request(), chamada pelo servidor.

-- Funções auxiliares
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
revoke execute on function public.touch_updated_at() from public, anon, authenticated;
