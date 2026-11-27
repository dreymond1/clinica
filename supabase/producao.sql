-- =============================================================
--  INSTALAÇÃO EM PRODUÇÃO — rode UMA VEZ no Supabase:
--  Painel do Supabase → SQL Editor → New query → cole tudo → Run.
--
--  Este arquivo é gerado a partir de supabase/migrations/*.sql
--  (mesmo conteúdo, na ordem) + o expediente padrão.
--  Não contém dados de exemplo.
-- =============================================================


-- >>>>>>>>>> supabase/migrations/20261127000001_schema.sql
-- =============================================================
--  Clínica — esquema da agenda
--  Fuso horário de referência: America/Sao_Paulo
--  Todas as datas/horas são gravadas como timestamptz (UTC internamente)
--  e convertidas explicitamente para America/Sao_Paulo nas funções.
-- =============================================================

create extension if not exists btree_gist with schema extensions;

-- -------------------------------------------------------------
-- Administradores (dono / secretária autorizada)
-- Não existe cadastro público: só entra quem estiver nesta tabela.
-- -------------------------------------------------------------
create table public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  name       text,
  created_at timestamptz not null default now()
);

-- Função auxiliar usada nas políticas RLS
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins a where a.user_id = auth.uid());
$$;

-- -------------------------------------------------------------
-- Configurações gerais da agenda (linha única)
-- -------------------------------------------------------------
create table public.clinic_settings (
  id                   smallint primary key default 1 check (id = 1),
  slot_minutes         smallint not null default 30 check (slot_minutes between 10 and 240),
  buffer_minutes       smallint not null default 0  check (buffer_minutes between 0 and 120),
  booking_horizon_days smallint not null default 60 check (booking_horizon_days between 1 and 365),
  min_notice_hours     smallint not null default 2  check (min_notice_hours between 0 and 168),
  updated_at           timestamptz not null default now()
);
insert into public.clinic_settings (id) values (1);

-- -------------------------------------------------------------
-- Expediente padrão por dia da semana (0 = domingo … 6 = sábado).
-- Vários intervalos por dia representam pausas (ex.: 08–12 e 13–18).
-- -------------------------------------------------------------
create table public.working_hours (
  id         bigint generated always as identity primary key,
  weekday    smallint not null check (weekday between 0 and 6),
  start_time time not null,
  end_time   time not null,
  constraint working_hours_valid check (end_time > start_time),
  constraint working_hours_no_overlap exclude using gist (
    weekday with =,
    tsrange('2000-01-01'::date + start_time, '2000-01-01'::date + end_time) with &&
  )
);

-- -------------------------------------------------------------
-- Bloqueios avulsos (horários, dias inteiros, férias, feriados)
-- -------------------------------------------------------------
create table public.time_blocks (
  id         uuid primary key default gen_random_uuid(),
  period     tstzrange not null,
  all_day    boolean not null default false,
  reason     text check (char_length(reason) <= 200),
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  constraint time_blocks_bounded check (
    not isempty(period) and lower(period) is not null and upper(period) is not null
  )
);
create index time_blocks_period_idx on public.time_blocks using gist (period);

-- -------------------------------------------------------------
-- Solicitações de interesse vindas do site (o visitante NUNCA marca direto)
-- slot_start/slot_end nulos = "quero ser contatado" sem horário escolhido
-- -------------------------------------------------------------
create table public.booking_requests (
  id              uuid primary key default gen_random_uuid(),
  slot_start      timestamptz,
  slot_end        timestamptz,
  name            text not null check (char_length(name) between 2 and 120),
  phone           text not null check (phone ~ '^[0-9]{10,13}$'),
  email           text check (email is null or (char_length(email) <= 200 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  service         text not null check (char_length(service) <= 60),
  notes           text check (char_length(notes) <= 1000),
  consent         boolean not null check (consent),
  consent_at      timestamptz not null default now(),
  ip_hash         text check (char_length(ip_hash) <= 128),
  status          text not null default 'pending'
                  check (status in ('pending', 'approved', 'rejected', 'suggested', 'contacted')),
  suggested_start timestamptz,
  admin_notes     text check (char_length(admin_notes) <= 1000),
  appointment_id  uuid,
  decided_at      timestamptz,
  decided_by      uuid references auth.users (id) on delete set null,
  created_at      timestamptz not null default now(),
  constraint booking_requests_slot_pair check ((slot_start is null) = (slot_end is null)),
  constraint booking_requests_slot_order check (slot_end is null or slot_end > slot_start)
);
create index booking_requests_status_idx on public.booking_requests (status, created_at desc);
create index booking_requests_slot_idx on public.booking_requests (slot_start) where status = 'pending';
create index booking_requests_phone_idx on public.booking_requests (phone, created_at);
create index booking_requests_ip_idx on public.booking_requests (ip_hash, created_at);

-- -------------------------------------------------------------
-- Consultas (criadas SOMENTE por administradores)
-- -------------------------------------------------------------
create table public.appointments (
  id            uuid primary key default gen_random_uuid(),
  period        tstzrange not null,
  patient_name  text not null check (char_length(patient_name) between 2 and 120),
  patient_phone text not null check (patient_phone ~ '^[0-9]{10,13}$'),
  patient_email text check (patient_email is null or char_length(patient_email) <= 200),
  service       text check (char_length(service) <= 60),
  notes         text check (char_length(notes) <= 1000),
  status        text not null default 'confirmed' check (status in ('confirmed', 'cancelled')),
  source        text not null default 'phone' check (source in ('site', 'phone', 'whatsapp', 'presencial', 'other')),
  request_id    uuid references public.booking_requests (id) on delete set null,
  created_by    uuid references auth.users (id) on delete set null default auth.uid(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint appointments_bounded check (
    not isempty(period) and lower(period) is not null and upper(period) is not null
  ),
  -- Dois agendamentos CONFIRMADOS nunca podem se sobrepor
  constraint appointments_no_overlap exclude using gist (period with &&) where (status = 'confirmed')
);
create index appointments_period_idx on public.appointments using gist (period);

alter table public.booking_requests
  add constraint booking_requests_appointment_fk
  foreign key (appointment_id) references public.appointments (id) on delete set null;

-- updated_at automático
create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger appointments_touch before update on public.appointments
  for each row execute function public.touch_updated_at();
create trigger clinic_settings_touch before update on public.clinic_settings
  for each row execute function public.touch_updated_at();

-- >>>>>>>>>> supabase/migrations/20261127000002_security.sql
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

-- >>>>>>>>>> supabase/migrations/20261127000003_functions.sql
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

-- >>>>>>>>>> supabase/migrations/20261127000004_realtime.sql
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

-- >>>>>>>>>> supabase/migrations/20261127000005_admin_working_hours.sql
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

-- >>>>>>>>>> Expediente padrão (ajustável depois no painel /admin/configuracoes)
-- seg–sex 08–12 e 13–18; sáb 08–12
insert into public.working_hours (weekday, start_time, end_time) values
  (1, '08:00', '12:00'), (1, '13:00', '18:00'),
  (2, '08:00', '12:00'), (2, '13:00', '18:00'),
  (3, '08:00', '12:00'), (3, '13:00', '18:00'),
  (4, '08:00', '12:00'), (4, '13:00', '18:00'),
  (5, '08:00', '12:00'), (5, '13:00', '18:00'),
  (6, '08:00', '12:00');
