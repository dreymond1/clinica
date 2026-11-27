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
