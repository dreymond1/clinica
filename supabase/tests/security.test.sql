-- =============================================================
--  Testes de segurança (pgTAP) — rode com:  npx supabase test db
--  Provam que anônimos e usuários comuns NÃO leem dados de
--  pacientes nem alteram a agenda; e que só admins conseguem.
-- =============================================================
begin;
create extension if not exists pgtap with schema extensions;

select plan(47);

-- ---------- Preparação: um admin e um usuário autenticado comum ----------
insert into auth.users (id, email, aud, role)
values ('11111111-1111-1111-1111-111111111111', 'admin@teste.local', 'authenticated', 'authenticated'),
       ('22222222-2222-2222-2222-222222222222', 'intruso@teste.local', 'authenticated', 'authenticated');
insert into public.admins (user_id, name) values ('11111111-1111-1111-1111-111111111111', 'Admin Teste');

-- ---------- 1. RLS ativo em TODAS as tabelas do schema public ----------
select is(
  (select count(*)::int from pg_tables where schemaname = 'public' and not rowsecurity),
  0,
  'RLS está ativado em todas as tabelas de public'
);

-- =============================================================
--  ANÔNIMO
-- =============================================================
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select throws_ok('select * from public.appointments', '42501', null, 'anon NÃO lê consultas');
select throws_ok('select * from public.booking_requests', '42501', null, 'anon NÃO lê solicitações');
select throws_ok('select * from public.admins', '42501', null, 'anon NÃO lê admins');
select throws_ok('select * from public.time_blocks', '42501', null, 'anon NÃO lê bloqueios');
select throws_ok('select * from public.working_hours', '42501', null, 'anon NÃO lê expediente direto');
select throws_ok('select * from public.clinic_settings', '42501', null, 'anon NÃO lê configurações direto');

select throws_ok(
  $$insert into public.appointments (period, patient_name, patient_phone)
    values (tstzrange(now() + interval '3 days', now() + interval '3 days 30 min'), 'Hacker', '21999999999')$$,
  '42501', null, 'anon NÃO cria consultas');
select throws_ok($$update public.appointments set status = 'cancelled'$$, '42501', null, 'anon NÃO edita consultas');
select throws_ok($$delete from public.appointments$$, '42501', null, 'anon NÃO apaga consultas');
select throws_ok(
  $$insert into public.time_blocks (period) values (tstzrange(now(), now() + interval '1 day'))$$,
  '42501', null, 'anon NÃO bloqueia horários');
select throws_ok($$delete from public.time_blocks$$, '42501', null, 'anon NÃO remove bloqueios');
select throws_ok($$update public.working_hours set end_time = '23:00'$$, '42501', null, 'anon NÃO altera expediente');
select throws_ok($$update public.clinic_settings set slot_minutes = 10$$, '42501', null, 'anon NÃO altera configurações');
select throws_ok(
  $$insert into public.booking_requests (name, phone, service, consent) values ('X', '21999999999', 'limpeza', true)$$,
  '42501', null, 'anon NÃO insere direto na tabela de solicitações (só via servidor)');
select throws_ok($$update public.booking_requests set status = 'approved'$$, '42501', null, 'anon NÃO edita solicitações');
select throws_ok($$delete from public.booking_requests$$, '42501', null, 'anon NÃO apaga solicitações');
select throws_ok($$select public.submit_booking_request(null, 'X', '21999999999', null, 'limpeza', null, true, null)$$,
  '42501', null, 'anon NÃO chama submit_booking_request diretamente');
select throws_ok($$select public.approve_request(gen_random_uuid())$$, '42501', null, 'anon NÃO aprova solicitações');
select throws_ok($$select * from public.admin_slot_grid(current_date, current_date + 6)$$, '42501', null, 'anon NÃO vê grade do admin');
select throws_ok($$select public.replace_working_hours('[]'::jsonb)$$, '42501', null, 'anon NÃO substitui expediente');
select throws_ok($$select * from private.slot_status(current_date, current_date, false)$$, '42501', null, 'anon NÃO acessa schema private');

-- A função pública só expõe 3 colunas, sem dados pessoais
select lives_ok($$select * from public.get_public_slots(current_date, current_date + 6)$$, 'anon lê status dos horários');
reset role;

-- Colunas retornadas por get_public_slots
select is(
  (select proargnames::text[] from pg_proc where proname = 'get_public_slots'),
  array['p_from', 'p_to', 'slot_start', 'slot_end', 'status'],
  'get_public_slots retorna apenas slot_start, slot_end e status'
);

-- =============================================================
--  AUTENTICADO, MAS NÃO-ADMIN
-- =============================================================
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);

select is((select count(*)::int from public.appointments), 0, 'não-admin não enxerga consultas');
select is((select count(*)::int from public.booking_requests), 0, 'não-admin não enxerga solicitações');
select is((select count(*)::int from public.time_blocks), 0, 'não-admin não enxerga bloqueios');
select throws_ok(
  $$insert into public.appointments (period, patient_name, patient_phone)
    values (tstzrange(now() + interval '3 days', now() + interval '3 days 30 min'), 'Intruso', '21999999999')$$,
  '42501', null, 'não-admin NÃO cria consultas');
select throws_ok(
  $$insert into public.time_blocks (period) values (tstzrange(now(), now() + interval '1 day'))$$,
  '42501', null, 'não-admin NÃO bloqueia horários');
select is_empty($$update public.booking_requests set status = 'approved' returning id$$, 'não-admin NÃO altera solicitações');
select is_empty($$update public.working_hours set end_time = '23:00' returning id$$, 'não-admin NÃO altera expediente');
select throws_ok($$select public.approve_request(gen_random_uuid())$$, '42501', null, 'não-admin NÃO aprova');
select throws_ok($$select public.replace_working_hours('[]'::jsonb)$$, '42501', null, 'não-admin NÃO substitui expediente');
select throws_ok($$select * from public.admin_slot_grid(current_date, current_date + 6)$$, '42501', null, 'não-admin NÃO vê grade do admin');
select throws_ok($$insert into public.admins (user_id) values ('22222222-2222-2222-2222-222222222222')$$,
  '42501', null, 'ninguém se autopromove a admin');
reset role;

-- =============================================================
--  ADMIN
-- =============================================================
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

select ok((select count(*) from public.appointments) > 0, 'admin lê consultas');
select ok((select count(*) from public.booking_requests) > 0, 'admin lê solicitações');

-- Constraint de conflito: duas consultas confirmadas sobrepostas
insert into public.appointments (period, patient_name, patient_phone)
values (tstzrange('2030-01-07 09:00-03', '2030-01-07 09:30-03'), 'Teste Um', '5521900000099');
select throws_ok(
  $$insert into public.appointments (period, patient_name, patient_phone)
    values (tstzrange('2030-01-07 09:15-03', '2030-01-07 09:45-03'), 'Teste Dois', '5521900000098')$$,
  '23P01', null, 'banco impede consultas confirmadas sobrepostas');
select lives_ok(
  $$insert into public.appointments (period, patient_name, patient_phone, status)
    values (tstzrange('2030-01-07 09:15-03', '2030-01-07 09:45-03'), 'Teste Cancelado', '5521900000097', 'cancelled')$$,
  'consulta cancelada pode ocupar o mesmo intervalo');

-- Aprovar solicitação cria consulta confirmada e ocupa o horário
create temporary table _req on commit drop as
  select id, slot_start from public.booking_requests
   where status = 'pending' and slot_start is not null order by slot_start limit 1;
select lives_ok($$select public.approve_request((select id from _req))$$, 'admin aprova solicitação');
select is((select status from public.booking_requests where id = (select id from _req)), 'approved', 'solicitação fica aprovada');
select is(
  (select count(*)::int from public.appointments a where a.status = 'confirmed' and lower(a.period) = (select slot_start from _req)),
  1, 'consulta confirmada criada no horário solicitado');
select throws_ok($$select public.approve_request((select id from _req))$$, 'P0001', 'already_decided', 'não aprova duas vezes');
reset role;

-- =============================================================
--  SERVIDOR (service_role): solicitações e limite
-- =============================================================
set local role service_role;
select lives_ok(
  $$select public.submit_booking_request(null, 'Pessoa Teste', '5521911112222', null, 'limpeza', null, true, 'iptest')$$,
  'servidor registra solicitação sem horário');
select throws_ok(
  $$select public.submit_booking_request(null, 'Pessoa Teste', '5521911112222', null, 'limpeza', null, false, 'iptest')$$,
  'P0001', 'consent_required', 'consentimento LGPD é obrigatório');
select throws_ok(
  $$select public.submit_booking_request('2001-01-01 10:00-03', 'Pessoa Teste', '5521933334444', null, 'limpeza', null, true, 'iptest')$$,
  'P0001', 'slot_unavailable', 'não aceita horário inexistente/passado');
select public.submit_booking_request(null, 'Pessoa Teste', '5521911112222', null, 'limpeza', null, true, 'iptest');
select public.submit_booking_request(null, 'Pessoa Teste', '5521911112222', null, 'limpeza', null, true, 'iptest');
select throws_ok(
  $$select public.submit_booking_request(null, 'Pessoa Teste', '5521911112222', null, 'limpeza', null, true, 'iptest')$$,
  'P0001', 'rate_limited_phone', 'limite de solicitações por telefone');
reset role;

select * from finish();
rollback;
