export type Appointment = {
  id: string;
  period: string;
  patient_name: string;
  patient_phone: string;
  patient_email: string | null;
  service: string | null;
  notes: string | null;
  status: "confirmed" | "cancelled";
  source: string;
  request_id: string | null;
};

export type TimeBlock = { id: string; period: string; all_day: boolean; reason: string | null };

export type BookingRequest = {
  id: string;
  slot_start: string | null;
  slot_end: string | null;
  name: string;
  phone: string;
  email: string | null;
  service: string;
  notes: string | null;
  status: "pending" | "approved" | "rejected" | "suggested" | "contacted";
  suggested_start: string | null;
  admin_notes: string | null;
  appointment_id: string | null;
  created_at: string;
};

export type GridSlot = { slot_start: string; slot_end: string; status: "available" | "unavailable" | "pending" };

/** Converte o texto de um tstzrange do Postgres ("[a,b)") em datas */
export function parseRange(r: string): { start: Date; end: Date } {
  const m = r.match(/^[[(]"?([^",]+)"?,"?([^")]+)"?[\])]$/);
  if (!m) throw new Error(`range inválido: ${r}`);
  const fix = (s: string) => new Date(s.replace(" ", "T").replace(/([+-]\d\d)$/, "$1:00"));
  return { start: fix(m[1]), end: fix(m[2]) };
}

export const overlaps = (a0: Date, a1: Date, b0: Date, b1: Date) => a0 < b1 && b0 < a1;
