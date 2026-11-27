-- =============================================================
--  Funções da agenda
-- =============================================================

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- -------------------------------------------------------------
-- Grade de horários (sem status) a partir do expediente padrão.
-- Datas interpretadas no fuso America/Sao_Paulo.
-- -------------------------------------------------------------
create or replace function private.slot_grid(p_from date, p_to date)
returns table (slot_start timestamptz, slot_end timestamptz)
language sql
stable
set search_path = ''
as $$
  with s as (
    select slot_minutes, buffer_minutes from public.clinic_settings where id = 1
  ),
  days as (
    select d::date as d
    from generate_series(p_from::timestamp, p_to::timestamp, interval '1 day') as d
  )
  select
    (gs.t at time zone 'America/Sao_Paulo')                                              as slot_start,
    ((gs.t + make_interval(mins => s.slot_minutes)) at time zone 'America/Sao_Paulo')  as slot_end
  from days
  join public.working_hours wh on wh.weekday = extract(dow from days.d)
  cross join s
  cross join lateral generate_series(
    days.d + wh.start_time,
    days.d + wh.end_time - make_interval(mins => s.slot_minutes),
    make_interval(mins => s.slot_minutes + s.buffer_minutes)
  ) as gs(t)
  order by 1;
$$;

-- -------------------------------------------------------------
-- Status de cada horário (uso interno)
-- -------------------------------------------------------------
create or replace function private.slot_status(p_from date, p_to date, p_respect_rules boolean)
returns table (slot_start timestamptz, slot_end timestamptz, status text)
language sql
stable
set search_path = ''
as $$
  with s as (
    select booking_horizon_days, min_notice_hours from public.clinic_settings where id = 1
  )
  select
    g.slot_start,
    g.slot_end,
    case
      when p_respect_rules and g.slot_start < now() + make_interval(hours => s.min_notice_hours) then 'unavailable'
      when p_respect_rules and g.slot_start > now() + make_interval(days => s.booking_horizon_days) then 'unavailable'
      when exists (
        select 1 from public.time_blocks b where b.period && tstzrange(g.slot_start, g.slot_end)
      ) then 'unavailable'
      when exists (
        select 1 from public.appointments a
        where a.status = 'confirmed' and a.period && tstzrange(g.slot_start, g.slot_end)
      ) then 'unavailable'
      when exists (
        select 1 from public.booking_requests r
        where r.status = 'pending' and r.slot_start is not null
          and tstzrange(r.slot_start, r.slot_end) && tstzrange(g.slot_start, g.slot_end)
      ) then 'pending'
      else 'available'
    end as status
  from private.slot_grid(p_from, p_to) g
  cross join s;
$$;

-- -------------------------------------------------------------
-- PÚBLICO: status dos horários. Retorna SOMENTE início, fim e status
-- ('available' | 'unavailable' | 'pending'). Nenhum dado pessoal.
-- Limitado a 14 dias por chamada.
-- -------------------------------------------------------------
create or replace function public.get_public_slots(p_from date, p_to date)
returns table (slot_start timestamptz, slot_end timestamptz, status text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_from is null or p_to is null or p_to < p_from then
    raise exception 'invalid_range';
  end if;
  if p_to - p_from > 13 then
    p_to := p_from + 13;
  end if;
  return query select * from private.slot_status(p_from, p_to, true);
end $$;

-- -------------------------------------------------------------
-- ADMIN: grade completa (sem regras de antecedência/horizonte)
-- -------------------------------------------------------------
create or replace function public.admin_slot_grid(p_from date, p_to date)
returns table (slot_start timestamptz, slot_end timestamptz, status text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_to - p_from > 41 then
    raise exception 'invalid_range';
  end if;
  return query select * from private.slot_status(p_from, p_to, false);
end $$;

-- -------------------------------------------------------------
-- Registrar solicitação de interesse.
-- Executável SOMENTE pelo servidor (service_role), depois de a
-- Server Action validar zod, honeypot e Turnstile.
-- Revalida tudo aqui e aplica limite de solicitações.
-- -------------------------------------------------------------
create or replace function public.submit_booking_request(
  p_slot_start timestamptz,
  p_name       text,
  p_phone      text,
  p_email      text,
  p_service    text,
  p_notes      text,
  p_consent    boolean,
  p_ip_hash    text
)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_slot_end timestamptz;
  v_status   text;
  v_id       uuid;
  v_local    date;
begin
  if p_consent is not true then
    raise exception 'consent_required';
  end if;

  -- Serializa solicitações do mesmo telefone (evita corrida no rate limit)
  perform pg_advisory_xact_lock(hashtext('booking:' || p_phone));

  -- Limite: 3 solicitações por telefone em 24h; 6 por IP em 1h
  if (select count(*) from public.booking_requests
      where phone = p_phone and created_at > now() - interval '24 hours') >= 3 then
    raise exception 'rate_limited_phone';
  end if;
  if p_ip_hash is not null and (select count(*) from public.booking_requests
      where ip_hash = p_ip_hash and created_at > now() - interval '1 hour') >= 6 then
    raise exception 'rate_limited_ip';
  end if;

  if p_slot_start is not null then
    v_local := (p_slot_start at time zone 'America/Sao_Paulo')::date;
    select s.slot_end, s.status into v_slot_end, v_status
    from private.slot_status(v_local, v_local, true) s
    where s.slot_start = p_slot_start;

    if v_slot_end is null or v_status not in ('available', 'pending') then
      raise exception 'slot_unavailable';
    end if;

    if exists (select 1 from public.booking_requests
               where phone = p_phone and slot_start = p_slot_start and status = 'pending') then
      raise exception 'duplicate_request';
    end if;
  end if;

  insert into public.booking_requests
    (slot_start, slot_end, name, phone, email, service, notes, consent, ip_hash)
  values
    (p_slot_start, v_slot_end, p_name, p_phone, nullif(p_email, ''), p_service, nullif(p_notes, ''), p_consent, p_ip_hash)
  returning id into v_id;

  return v_id;
end $$;

-- -------------------------------------------------------------
-- ADMIN: aprovar solicitação → cria consulta confirmada (atômico).
-- p_start/p_end permitem aprovar em outro horário (ex.: sugerido).
-- A constraint appointments_no_overlap impede conflito.
-- -------------------------------------------------------------
create or replace function public.approve_request(
  p_request_id uuid,
  p_start      timestamptz default null,
  p_end        timestamptz default null
)
returns uuid
language plpgsql
volatile
security invoker
set search_path = ''
as $$
declare
  r     public.booking_requests%rowtype;
  v_app uuid;
  v_start timestamptz;
  v_end   timestamptz;
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select * into r from public.booking_requests where id = p_request_id for update;
  if not found then
    raise exception 'not_found';
  end if;
  if r.status not in ('pending', 'suggested') then
    raise exception 'already_decided';
  end if;

  v_start := coalesce(p_start, r.suggested_start, r.slot_start);
  if v_start is null then
    raise exception 'no_slot';
  end if;
  v_end := coalesce(
    p_end,
    case when p_start is null and r.suggested_start is null then r.slot_end end,
    v_start + make_interval(mins => (select slot_minutes from public.clinic_settings where id = 1))
  );

  insert into public.appointments
    (period, patient_name, patient_phone, patient_email, service, notes, status, source, request_id)
  values
    (tstzrange(v_start, v_end), r.name, r.phone, r.email, r.service, r.notes, 'confirmed', 'site', r.id)
  returning id into v_app;

  update public.booking_requests
     set status = 'approved', appointment_id = v_app, decided_at = now(), decided_by = auth.uid()
   where id = r.id;

  return v_app;
end $$;

-- ---------------- Privilégios de execução ----------------
revoke execute on all functions in schema private from public, anon, authenticated;

revoke execute on function public.get_public_slots(date, date) from public;
grant  execute on function public.get_public_slots(date, date) to anon, authenticated;

revoke execute on function public.admin_slot_grid(date, date) from public, anon;
grant  execute on function public.admin_slot_grid(date, date) to authenticated;

revoke execute on function public.submit_booking_request(timestamptz, text, text, text, text, text, boolean, text)
  from public, anon, authenticated;
grant  execute on function public.submit_booking_request(timestamptz, text, text, text, text, text, boolean, text)
  to service_role;

revoke execute on function public.approve_request(uuid, timestamptz, timestamptz) from public, anon;
grant  execute on function public.approve_request(uuid, timestamptz, timestamptz) to authenticated;

-- O schema private não é exposto pela API e só é usado pelas funções security definer acima.
