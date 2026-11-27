import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import { ptBR } from "date-fns/locale";

/** Fuso usado em todo o sistema */
export const TZ = "America/Sao_Paulo";

/** Datas "de calendário" são strings yyyy-MM-dd (sem fuso), para evitar ambiguidades. */
export type DateKey = string;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export function isDateKey(v: string): v is DateKey {
  return DATE_RE.test(v) && !Number.isNaN(Date.parse(`${v}T12:00:00Z`));
}

/** Hoje em São Paulo */
export function todayKey(now: Date = new Date()): DateKey {
  return formatInTimeZone(now, TZ, "yyyy-MM-dd");
}

function keyToUtcNoon(key: DateKey) {
  return new Date(`${key}T12:00:00Z`);
}

export function addDays(key: DateKey, n: number): DateKey {
  const d = keyToUtcNoon(key);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** 0 = domingo … 6 = sábado */
export function weekday(key: DateKey): number {
  return keyToUtcNoon(key).getUTCDay();
}

/** Segunda-feira da semana da data */
export function weekStart(key: DateKey): DateKey {
  const wd = weekday(key);
  return addDays(key, wd === 0 ? -6 : 1 - wd);
}

export function weekDays(start: DateKey): DateKey[] {
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/** Data (São Paulo) de um instante ISO */
export function dateKeyOf(iso: string | Date): DateKey {
  return formatInTimeZone(iso, TZ, "yyyy-MM-dd");
}

export function formatTime(iso: string | Date) {
  return formatInTimeZone(iso, TZ, "HH:mm");
}

export function formatDayShort(key: DateKey) {
  return formatInTimeZone(keyToUtcNoon(key), "UTC", "EEE dd/MM", { locale: ptBR }).replace(".", "");
}

export function formatDayLong(key: DateKey) {
  return formatInTimeZone(keyToUtcNoon(key), "UTC", "EEEE, d 'de' MMMM", { locale: ptBR });
}

export function formatDateTimeLong(iso: string | Date) {
  return formatInTimeZone(iso, TZ, "EEEE, d 'de' MMMM 'às' HH:mm", { locale: ptBR });
}

export function formatRange(startKey: DateKey, endKey: DateKey) {
  const a = keyToUtcNoon(startKey);
  const b = keyToUtcNoon(endKey);
  const sameMonth = a.getUTCMonth() === b.getUTCMonth();
  const left = formatInTimeZone(a, "UTC", sameMonth ? "d" : "d 'de' MMM", { locale: ptBR });
  const right = formatInTimeZone(b, "UTC", "d 'de' MMM 'de' yyyy", { locale: ptBR });
  return `${left} a ${right}`;
}

/** Converte data + hora locais de São Paulo para instante UTC (ISO) */
export function spToIso(key: DateKey, time: string): string {
  return fromZonedTime(`${key}T${time.length === 5 ? `${time}:00` : time}`, TZ).toISOString();
}
