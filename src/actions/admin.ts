"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { getServerSupabase } from "@/lib/supabase/server";
import { site } from "@/config/site";
import {
  appointmentSchema,
  blockSchema,
  firstError,
  settingsSchema,
  uuidSchema,
  workingHoursSchema,
} from "@/lib/validation";
import { addDays, spToIso } from "@/lib/time";

export type ActionResult<T = undefined> = { ok: true; data?: T; message?: string } | { ok: false; message: string };

function dbError(e: { code?: string; message?: string } | null): string {
  if (!e) return "Erro desconhecido.";
  if (e.code === "23P01") return "Conflito: já existe uma consulta confirmada nesse horário.";
  if (e.code === "42501" || e.message?.includes("forbidden")) return "Sem permissão.";
  if (e.message?.includes("already_decided")) return "Esta solicitação já foi decidida.";
  if (e.message?.includes("no_slot")) return "Defina um horário para aprovar.";
  if (e.code === "23514") return "Dados inválidos.";
  console.error(e);
  return "Não foi possível salvar. Tente novamente.";
}

function refresh() {
  revalidatePath("/admin", "layout");
}

/* ======================= Autenticação ======================= */

const loginSchema = z.object({ email: z.email("E-mail inválido."), password: z.string().min(1, "Informe a senha.") });

export async function signInWithPassword(_: unknown, fd: FormData): Promise<ActionResult> {
  const parsed = loginSchema.safeParse({ email: fd.get("email"), password: fd.get("password") });
  if (!parsed.success) return { ok: false, message: firstError(parsed.error) };
  const supabase = await getServerSupabase();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (error.code === "email_not_confirmed")
      return {
        ok: false,
        message:
          "Este e-mail ainda não foi confirmado. No Supabase, em Authentication → Users, confirme o usuário (ou recrie marcando “Auto Confirm User”).",
      };
    if (error.code === "invalid_credentials")
      return { ok: false, message: "E-mail ou senha incorretos." };
    if (error.status === 429) return { ok: false, message: "Muitas tentativas. Aguarde alguns minutos e tente de novo." };
    console.error("login", error.code, error.status, error.message);
    return {
      ok: false,
      message: `Não foi possível conectar ao servidor de login. Tente novamente em instantes. (código: ${error.code ?? error.name ?? "?"}/${error.status ?? "?"})`,
    };
  }
  redirect("/admin");
}

export async function sendMagicLink(_: unknown, fd: FormData): Promise<ActionResult> {
  const parsed = z.email().safeParse(fd.get("email"));
  if (!parsed.success) return { ok: false, message: "E-mail inválido." };
  const supabase = await getServerSupabase();
  // shouldCreateUser: false → nunca cria conta nova (sem cadastro público)
  await supabase.auth.signInWithOtp({
    email: parsed.data,
    options: { shouldCreateUser: false, emailRedirectTo: `${site.url}/admin/auth/callback` },
  });
  // Resposta genérica (não revela se o e-mail existe)
  return { ok: true, message: "Se este e-mail tiver acesso, você receberá um link para entrar." };
}

export async function signOut() {
  const supabase = await getServerSupabase();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

/* ======================= Consultas ======================= */

export async function saveAppointment(input: unknown): Promise<ActionResult<{ id: string }>> {
  const { supabase } = await requireAdmin();
  const parsed = appointmentSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: firstError(parsed.error) };
  const v = parsed.data;
  const row = {
    period: `[${spToIso(v.date, v.start)},${spToIso(v.date, v.end)})`,
    patient_name: v.patientName,
    patient_phone: v.patientPhone,
    patient_email: v.patientEmail,
    service: v.service ?? null,
    notes: v.notes,
    source: v.source,
  };
  const q = v.id
    ? supabase.from("appointments").update(row).eq("id", v.id).select("id").single()
    : supabase.from("appointments").insert({ ...row, status: "confirmed" }).select("id").single();
  const { data, error } = await q;
  if (error) return { ok: false, message: dbError(error) };
  refresh();
  return { ok: true, data: { id: data.id }, message: v.id ? "Consulta atualizada." : "Consulta criada." };
}

export async function cancelAppointment(id: string): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  if (!uuidSchema.safeParse(id).success) return { ok: false, message: "ID inválido." };
  const { error } = await supabase.from("appointments").update({ status: "cancelled" }).eq("id", id);
  if (error) return { ok: false, message: dbError(error) };
  refresh();
  return { ok: true, message: "Consulta cancelada." };
}

/* ======================= Solicitações ======================= */

const approveSchema = z.object({
  id: z.uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  start: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  end: z.string().regex(/^\d{2}:\d{2}$/).optional(),
});

export async function approveRequest(input: unknown): Promise<ActionResult<{ appointmentId: string }>> {
  const { supabase } = await requireAdmin();
  const parsed = approveSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: firstError(parsed.error) };
  const { id, date, start, end } = parsed.data;
  const params: Record<string, string> = { p_request_id: id };
  if (date && start) params.p_start = spToIso(date, start);
  if (date && end) params.p_end = spToIso(date, end);
  const { data, error } = await supabase.rpc("approve_request", params);
  if (error) return { ok: false, message: dbError(error) };
  refresh();
  return { ok: true, data: { appointmentId: data as string }, message: "Solicitação aprovada e consulta confirmada." };
}

const decideSchema = z.object({
  id: z.uuid(),
  status: z.enum(["rejected", "contacted"]),
  note: z.string().trim().max(1000).optional(),
});

export async function decideRequest(input: unknown): Promise<ActionResult> {
  const { supabase, user } = await requireAdmin();
  const parsed = decideSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: firstError(parsed.error) };
  const { id, status, note } = parsed.data;
  const { error } = await supabase
    .from("booking_requests")
    .update({ status, admin_notes: note || null, decided_at: new Date().toISOString(), decided_by: user.id })
    .eq("id", id)
    .in("status", ["pending", "suggested"]);
  if (error) return { ok: false, message: dbError(error) };
  refresh();
  return { ok: true, message: status === "rejected" ? "Solicitação recusada." : "Marcada como contatada." };
}

const suggestSchema = z.object({
  id: z.uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida."),
  start: z.string().regex(/^\d{2}:\d{2}$/, "Hora inválida."),
});

export async function suggestRequest(input: unknown): Promise<ActionResult<{ start: string }>> {
  const { supabase } = await requireAdmin();
  const parsed = suggestSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: firstError(parsed.error) };
  const start = spToIso(parsed.data.date, parsed.data.start);
  const { error } = await supabase
    .from("booking_requests")
    .update({ status: "suggested", suggested_start: start })
    .eq("id", parsed.data.id)
    .in("status", ["pending", "suggested"]);
  if (error) return { ok: false, message: dbError(error) };
  refresh();
  return { ok: true, data: { start }, message: "Sugestão registrada. Envie pelo WhatsApp." };
}

export async function deleteRequest(id: string): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  if (!uuidSchema.safeParse(id).success) return { ok: false, message: "ID inválido." };
  const { error } = await supabase.from("booking_requests").delete().eq("id", id);
  if (error) return { ok: false, message: dbError(error) };
  refresh();
  return { ok: true, message: "Solicitação excluída." };
}

/* ======================= Bloqueios ======================= */

export async function createBlock(input: unknown): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const parsed = blockSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: firstError(parsed.error) };
  const v = parsed.data;
  const start = v.allDay ? spToIso(v.startDate, "00:00") : spToIso(v.startDate, v.startTime!);
  const end = v.allDay ? spToIso(addDays(v.endDate, 1), "00:00") : spToIso(v.endDate, v.endTime!);
  const { error } = await supabase
    .from("time_blocks")
    .insert({ period: `[${start},${end})`, all_day: v.allDay, reason: v.reason || null });
  if (error) return { ok: false, message: dbError(error) };
  refresh();
  return { ok: true, message: "Bloqueio criado." };
}

export async function deleteBlock(id: string): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  if (!uuidSchema.safeParse(id).success) return { ok: false, message: "ID inválido." };
  const { error } = await supabase.from("time_blocks").delete().eq("id", id);
  if (error) return { ok: false, message: dbError(error) };
  refresh();
  return { ok: true, message: "Bloqueio removido." };
}

/* ======================= Configurações ======================= */

export async function saveSettings(input: unknown): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: firstError(parsed.error) };
  const v = parsed.data;
  const { error } = await supabase
    .from("clinic_settings")
    .update({
      slot_minutes: v.slotMinutes,
      buffer_minutes: v.bufferMinutes,
      booking_horizon_days: v.bookingHorizonDays,
      min_notice_hours: v.minNoticeHours,
    })
    .eq("id", 1);
  if (error) return { ok: false, message: dbError(error) };
  refresh();
  return { ok: true, message: "Configurações salvas." };
}

export async function saveWorkingHours(input: unknown): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const parsed = workingHoursSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: firstError(parsed.error) };
  // Substitui o expediente inteiro numa única transação
  const { error } = await supabase.rpc("replace_working_hours", { p_rows: parsed.data });
  if (error) return { ok: false, message: dbError(error) };
  refresh();
  return { ok: true, message: "Expediente salvo." };
}
