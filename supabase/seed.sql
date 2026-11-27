-- =============================================================
--  Seed de EXEMPLO (somente desenvolvimento local)
--  Nomes e telefones fictícios. Não rode em produção, ou apague
--  as consultas/solicitações de exemplo depois.
-- =============================================================

-- Expediente padrão: seg–sex 08–12 e 13–18 (almoço 12–13); sáb 08–12
insert into public.working_hours (weekday, start_time, end_time) values
  (1, '08:00', '12:00'), (1, '13:00', '18:00'),
  (2, '08:00', '12:00'), (2, '13:00', '18:00'),
  (3, '08:00', '12:00'), (3, '13:00', '18:00'),
  (4, '08:00', '12:00'), (4, '13:00', '18:00'),
  (5, '08:00', '12:00'), (5, '13:00', '18:00'),
  (6, '08:00', '12:00');

update public.clinic_settings
   set slot_minutes = 30, buffer_minutes = 0, booking_horizon_days = 60, min_notice_hours = 2
 where id = 1;

-- Dados de exemplo relativos à data atual (fuso de São Paulo)
do $$
declare
  d1 date := (now() at time zone 'America/Sao_Paulo')::date + 1;
  d2 date;
  d3 date;
  tz text := 'America/Sao_Paulo';
  req uuid;
begin
  -- garante dias úteis
  while extract(dow from d1) in (0, 6) loop d1 := d1 + 1; end loop;
  d2 := d1 + 1; while extract(dow from d2) in (0, 6) loop d2 := d2 + 1; end loop;
  d3 := d2 + 1; while extract(dow from d3) in (0, 6) loop d3 := d3 + 1; end loop;

  insert into public.appointments (period, patient_name, patient_phone, service, source, notes) values
    (tstzrange((d1 + time '09:00') at time zone tz, (d1 + time '09:30') at time zone tz), 'Paciente Exemplo A', '5521900000001', 'limpeza', 'phone', 'Exemplo do seed'),
    (tstzrange((d1 + time '14:00') at time zone tz, (d1 + time '15:00') at time zone tz), 'Paciente Exemplo B', '5521900000002', 'canal', 'whatsapp', 'Exemplo do seed'),
    (tstzrange((d2 + time '10:00') at time zone tz, (d2 + time '10:30') at time zone tz), 'Paciente Exemplo C', '5521900000003', 'avaliacao', 'phone', null);

  insert into public.time_blocks (period, all_day, reason) values
    (tstzrange((d3 + time '13:00') at time zone tz, (d3 + time '18:00') at time zone tz), false, 'Curso de atualização (exemplo)');

  insert into public.booking_requests (slot_start, slot_end, name, phone, email, service, notes, consent, ip_hash) values
    ((d1 + time '10:00') at time zone tz, (d1 + time '10:30') at time zone tz, 'Interessado Exemplo 1', '5521900000011', null, 'clareamento', 'Prefiro manhã', true, 'seed'),
    ((d2 + time '15:30') at time zone tz, (d2 + time '16:00') at time zone tz, 'Interessado Exemplo 2', '5521900000012', 'exemplo2@exemplo.com', 'ortodontia', null, true, 'seed'),
    (null, null, 'Interessado Exemplo 3', '5521900000013', null, 'implantes', 'Quero ser contatado à tarde', true, 'seed');
end $$;
